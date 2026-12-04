---
'@scalar/json-magic': patch
---

Check dependencies of a literal value used as a schema through a native OpenAPI reference when custom references are enabled. Validation and pruning both report missing local dependencies. Pruning keeps live `$dynamicRef` targets and preserves the original example or default value.
