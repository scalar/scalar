---
'@scalar/helpers': patch
'@scalar/workspace-store': patch
---

Resolve environment variables written with whitespace inside the braces, such as `{{ baseUrl }}`. Try the exact name first, then the trimmed name. Preserve the placeholder when there is no matching environment variable.
