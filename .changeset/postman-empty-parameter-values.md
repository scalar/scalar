---
"@scalar/postman-to-openapi": patch
---

fix: infer string schemas for blank Postman query and header values and for non-finite numbers. When merging requests, use populated examples to infer the shared parameter type and preserve blank and valueless examples.
