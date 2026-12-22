---
description: "Security schemes and requirements that generated clients cannot authenticate with."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/security, which is where the links on this page resolve.
-->

# Security

Security schemes and requirements that generated clients cannot authenticate with.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Security/MissingConfiguration`](#securitymissingconfiguration) | `info` | Neither the config nor the document declares root security. |
| [`Security/SchemeNotFound`](#securityschemenotfound) | `warn` | A referenced security scheme is undefined or has no client option supplying its credential. |

## Security/MissingConfiguration

Neither the config nor the document declares root security.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

Security schemes are defined, but neither the document nor the configuration declares root security, so generated clients default to unauthenticated requests.

**Changing or silencing it**

Each finding's suppression key is `root`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Security/MissingConfiguration": "off"
    },
    "ignored": {
      "Security/MissingConfiguration": "<suppression key>"
    }
  }
}
```

## Security/SchemeNotFound

A referenced security scheme is undefined or has no client option supplying its credential.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A security requirement references a scheme that is not defined, a required scheme has no client option supplying its credential, a client option references a scheme that does not exist, or a client option is bound to an HTTP scheme whose keyword no generated client implements (see `Unsupported/HttpAuthScheme`), so it is never sent.

**Changing or silencing it**

Each finding's suppression key is the scheme name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Security/SchemeNotFound": "info"
    },
    "ignored": {
      "Security/SchemeNotFound": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
