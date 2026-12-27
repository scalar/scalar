---
"@scalar/asyncapi-upgrader": patch
---

Keep the allowed values, default, examples and description of channel parameters when upgrading AsyncAPI 2.x documents. They are moved from the parameter's `schema` to the parameter itself, where AsyncAPI 3.0 expects them.
