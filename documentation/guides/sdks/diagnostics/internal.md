---
description: "The diagnostics engine reporting on itself."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/internal, which is where the links on this page resolve.
-->

# Internal

The diagnostics engine reporting on itself.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Internal/RuleCrash`](#internalrulecrash) | `warn` | A diagnostics rule crashed and was skipped for this run. |

## Internal/RuleCrash

A diagnostics rule crashed and was skipped for this run.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | The generator (`internal`) |

**When it fires**

A diagnostics rule itself failed and was skipped for this build. Your SDK still generates; the finding tells you one check did not run.

**Changing or silencing it**

Each finding's suppression key is the crashing rule's code.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Internal/RuleCrash": "info"
    },
    "ignored": {
      "Internal/RuleCrash": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
