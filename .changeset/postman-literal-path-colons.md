---
"@scalar/postman-to-openapi": patch
---

Keep colons inside Postman request path segments literal instead of converting them into path parameters, so URLs like `/v1/operations:batchGet` import correctly.
