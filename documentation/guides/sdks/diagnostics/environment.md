---
description: "Configured environments that generated clients cannot use as base URLs."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/environment, which is where the links on this page resolve.
-->

# Environments

Configured environments that generated clients cannot use as base URLs.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Environment/InvalidURL`](#environmentinvalidurl) | `warn` | A configured environment value is not an absolute URL. |

## Environment/InvalidURL

A configured environment value is not an absolute URL.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration or API description (`document`) |

**When it fires**

An `environments` value is not an absolute URL. Generated clients use environments as base URLs, so a relative value produces an SDK that cannot send a request without a manual override. Set an absolute URL in [`environments`](../configuration.md#environments). If the environment was generated from a server in your API description, you can also fix the server URL there and regenerate the SDK configuration.

**Changing or silencing it**

Each finding's suppression key is the environment name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Environment/InvalidURL": "info"
    },
    "ignored": {
      "Environment/InvalidURL": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
