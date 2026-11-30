---
'@scalar/openapi-upgrader': patch
'@scalar/workspace-store': patch
'@scalar/json-magic': patch
'@scalar/helpers': patch
---

Honor operation-level `produces` for shared Swagger 2.0 responses, including direct references and aliases across documents. Operations that use the same media types reuse the same converted response. Upgrading also preserves literal `$ref` values that point to shared responses in examples and vendor extensions.
