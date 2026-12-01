---
'@scalar/api-client': patch
'@scalar/blocks': patch
'@scalar/workspace-store': patch
---

Prefill required path parameters from OpenAPI 3.1 and later schema constants in Test Request so the request can be sent without entering the fixed value manually.

Keep path placeholders in code samples for older API descriptions when a schema constant is the only supplied value. Accept populated OpenAPI 3.2 path examples authored with `dataValue` or `serializedValue` when sending requests.
