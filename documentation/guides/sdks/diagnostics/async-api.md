---
description: "Checks on an AsyncAPI document and the configuration that binds its channels to methods, plus configuration that only applies to OpenAPI input."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/async-api, which is where the links on this page resolve.
-->

# AsyncAPI

Checks on an AsyncAPI document and the configuration that binds its channels to methods, plus configuration that only applies to OpenAPI input.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`AsyncApi/AmbiguousProtocol`](#asyncapiambiguousprotocol) | `warn` | A channel's servers disagree about the protocol; document order picked one. |
| [`AsyncApi/ChannelNotConfigured`](#asyncapichannelnotconfigured) | `warn` | A declared channel is bound by no configured method, so it is not in the SDK. |
| [`AsyncApi/NoMethodsGenerated`](#asyncapinomethodsgenerated) | `warn` | A configured target gets no operations at all from the AsyncAPI document. |
| [`AsyncApi/OperationNotFound`](#asyncapioperationnotfound) | `warn` | A configured AsyncAPI operation id does not target the bound channel. |
| [`AsyncApi/TransformationsIgnored`](#asyncapitransformationsignored) | `info` | Configured openapi.transformations are skipped for a non-OpenAPI input. |
| [`AsyncApi/UnnamedSecurityScheme`](#asyncapiunnamedsecurityscheme) | `warn` | A server states a security scheme inline, so no credential is generated. |
| [`AsyncApi/UnsendablePayload`](#asyncapiunsendablepayload) | `warn` | A channel is configured at a bodyless verb, so the messages it sends are dropped. |

## AsyncApi/AmbiguousProtocol

A channel's servers disagree about the protocol; document order picked one.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A channel's servers disagree on protocol; names which one won.

**Changing or silencing it**

Each finding's suppression key is the channel id, such as `chat`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "AsyncApi/AmbiguousProtocol": "info"
    },
    "ignored": {
      "AsyncApi/AmbiguousProtocol": "<suppression key>"
    }
  }
}
```

## AsyncApi/ChannelNotConfigured

A declared channel is bound by no configured method, so it is not in the SDK.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

The document declares a channel no configured method binds.

**Changing or silencing it**

Each finding's suppression key is the channel id.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "AsyncApi/ChannelNotConfigured": "info"
    },
    "ignored": {
      "AsyncApi/ChannelNotConfigured": "<suppression key>"
    }
  }
}
```

## AsyncApi/NoMethodsGenerated

A configured target gets no operations at all from the AsyncAPI document.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A target ends up with models and a client but no methods.

**Changing or silencing it**

Each finding's suppression key is `/channels`; the target is in the finding's `target` field.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "AsyncApi/NoMethodsGenerated": "info"
    },
    "ignored": {
      "AsyncApi/NoMethodsGenerated": "<suppression key>"
    }
  }
}
```

## AsyncApi/OperationNotFound

A configured AsyncAPI operation id does not target the bound channel.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

`asyncapi.operations` names ids no operation on the channel answers to.

**Changing or silencing it**

Each finding's suppression key is the channel id and the operation ids it lists, such as `chat sendMessage`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "AsyncApi/OperationNotFound": "info"
    },
    "ignored": {
      "AsyncApi/OperationNotFound": "<suppression key>"
    }
  }
}
```

## AsyncApi/TransformationsIgnored

Configured openapi.transformations are skipped for a non-OpenAPI input.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your SDK configuration (`config`) |

**When it fires**

`openapi.transformations` is configured for a document that is not OpenAPI.

**Changing or silencing it**

Each finding's suppression key is `/openapi/transformations`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "AsyncApi/TransformationsIgnored": "off"
    },
    "ignored": {
      "AsyncApi/TransformationsIgnored": "<suppression key>"
    }
  }
}
```

## AsyncApi/UnnamedSecurityScheme

A server states a security scheme inline, so no credential is generated.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A server states a security scheme inline instead of referencing one.

**Changing or silencing it**

Each finding's suppression key is the server name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "AsyncApi/UnnamedSecurityScheme": "info"
    },
    "ignored": {
      "AsyncApi/UnnamedSecurityScheme": "<suppression key>"
    }
  }
}
```

## AsyncApi/UnsendablePayload

A channel is configured at a bodyless verb, so the messages it sends are dropped.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

An HTTP channel's outbound payloads sit on a verb that cannot carry a body.

**Changing or silencing it**

Each finding's suppression key is the channel id.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "AsyncApi/UnsendablePayload": "info"
    },
    "ignored": {
      "AsyncApi/UnsendablePayload": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
