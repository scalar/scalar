---
description: "Response bodies the generated runtimes cannot decode."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/response, which is where the links on this page resolve.
-->

# Responses

Response bodies the generated runtimes cannot decode.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Response/UnsupportedContentType`](#responseunsupportedcontenttype) | `warn` | A configured operation declares a response content type the generator cannot decode. |

## Response/UnsupportedContentType

A configured operation declares a response content type the generator cannot decode.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A configured operation declares a response media type no generated runtime can decode — anything outside JSON, JSON Lines, server-sent events, CSV, plain text, and binary — so the body is handed back as opaque bytes.

**Changing or silencing it**

Each finding's suppression key is `<verb> <path> <status> <contentType>`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Response/UnsupportedContentType": "info"
    },
    "ignored": {
      "Response/UnsupportedContentType": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
