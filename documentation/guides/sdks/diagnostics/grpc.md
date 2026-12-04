---
description: "Checks on an SDK generated from a proto file and its services."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/grpc, which is where the links on this page resolve.
-->

# gRPC

Checks on an SDK generated from a proto file and its services.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Grpc/NoMethodsGenerated`](#grpcnomethodsgenerated) | `warn` | A configured target gets no operations at all from the proto input. |
| [`Grpc/ServiceNotFound`](#grpcservicenotfound) | `warn` | A configured grpc.services key names no service in the proto. |
| [`Grpc/ServiceNotPlaced`](#grpcservicenotplaced) | `info` | A service the proto declares is not one the SDK is generated from. |
| [`Grpc/ServicePlacementUnapplied`](#grpcserviceplacementunapplied) | `warn` | A configured grpc.services block states fields that are not in effect. |
| [`Grpc/TranscodeQueryFormat`](#grpctranscodequeryformat) | `warn` | Configured query settings do not match what a transcoding gateway parses. |
| [`Grpc/UnspellableProcedure`](#grpcunspellableprocedure) | `warn` | A service or RPC name cannot be written as a config endpoint, so it is skipped. |

## Grpc/NoMethodsGenerated

A configured target gets no operations at all from the proto input.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A configured target gets no operations at all from the proto input.

**Changing or silencing it**

Each finding's suppression key is `grpc`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Grpc/NoMethodsGenerated": "info"
    },
    "ignored": {
      "Grpc/NoMethodsGenerated": "<suppression key>"
    }
  }
}
```

## Grpc/ServiceNotFound

A configured grpc.services key names no service in the proto.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A configured `grpc.services` key names no service in the proto.

**Changing or silencing it**

Each finding's suppression key is the service name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Grpc/ServiceNotFound": "info"
    },
    "ignored": {
      "Grpc/ServiceNotFound": "<suppression key>"
    }
  }
}
```

## Grpc/ServiceNotPlaced

A service the proto declares is not one the SDK is generated from.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

A service the proto declares is not one the SDK is generated from.

**Changing or silencing it**

Each finding's suppression key is the service name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Grpc/ServiceNotPlaced": "off"
    },
    "ignored": {
      "Grpc/ServiceNotPlaced": "<suppression key>"
    }
  }
}
```

## Grpc/ServicePlacementUnapplied

A configured grpc.services block states fields that are not in effect.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A configured `grpc.services` block states fields that are not in effect.

**Changing or silencing it**

Each finding's suppression key is `<service> <field> …`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Grpc/ServicePlacementUnapplied": "info"
    },
    "ignored": {
      "Grpc/ServicePlacementUnapplied": "<suppression key>"
    }
  }
}
```

## Grpc/TranscodeQueryFormat

Configured query settings do not match what a transcoding gateway parses.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

The configured query settings do not match what a transcoding gateway parses.

**Changing or silencing it**

Each finding's suppression key is the settings, such as `arrayFormat nestedFormat`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Grpc/TranscodeQueryFormat": "info"
    },
    "ignored": {
      "Grpc/TranscodeQueryFormat": "<suppression key>"
    }
  }
}
```

## Grpc/UnspellableProcedure

A service or RPC name cannot be written as a config endpoint, so it is skipped.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A service or RPC name cannot be written as a config endpoint, so it is skipped.

**Changing or silencing it**

Each finding's suppression key is the service name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Grpc/UnspellableProcedure": "info"
    },
    "ignored": {
      "Grpc/UnspellableProcedure": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
