---
'@scalar/workspace-store': patch
---

Send array properties in `application/x-www-form-urlencoded` bodies as repeated fields (`tags=a&tags=b`) instead of a single JSON string, following the OpenAPI default. Keep arrays and `encoding` styles after form edits, and show JSON instead of `[object Object]` for arrays of objects in code samples.
