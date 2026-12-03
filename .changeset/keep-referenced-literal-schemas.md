---
'@scalar/json-magic': patch
---

Preserve dependencies of a literal value used as a schema through a native OpenAPI reference during pruning with custom references enabled. This keeps live `$dynamicRef` targets while leaving the original example or default value intact.
