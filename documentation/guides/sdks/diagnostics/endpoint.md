---
description: "Operations in the API description that no SDK generates."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/endpoint, which is where the links on this page resolve.
-->

# Endpoints

Operations in the API description that no SDK generates.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Endpoint/NotConfigured`](#endpointnotconfigured) | `info` | A document operation is not placed by any config resource. |

## Endpoint/NotConfigured

A document operation is not placed by any config resource.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your SDK configuration (`config`) |

**When it fires**

The document declares an operation that no resource places and `ignoredEndpoints` does not list. Configuration is the allow-list, so the operation is generated in no SDK at all.

**Changing or silencing it**

Each finding's suppression key is the endpoint.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Endpoint/NotConfigured": "off"
    },
    "ignored": {
      "Endpoint/NotConfigured": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
