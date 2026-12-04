---
description: "Generated method signatures whose public names the configuration does not choose."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/method, which is where the links on this page resolve.
-->

# Methods

Generated method signatures whose public names the configuration does not choose.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Method/BodyRootParamUnnamed`](#methodbodyrootparamunnamed) | `info` | A configured method has an inline unnamed request body and no bodyParamName. |

## Method/BodyRootParamUnnamed

A configured method has an inline unnamed request body and no bodyParamName.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your SDK configuration (`config`) |

**When it fires**

A method's JSON request body is an inline schema with no `title` and the method sets no `bodyParamName`, so the public parameter name for the whole body is generator-derived rather than chosen.

**Changing or silencing it**

Each finding's suppression key is the endpoint.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Method/BodyRootParamUnnamed": "off"
    },
    "ignored": {
      "Method/BodyRootParamUnnamed": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
