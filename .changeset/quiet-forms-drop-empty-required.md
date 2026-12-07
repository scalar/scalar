---
'@scalar/openapi-upgrader': patch
---

Leave out `required` on the form request body schema when no OpenAPI 2.0 `formData` parameter is required, so the upgraded OpenAPI 3.0 document stays valid.
