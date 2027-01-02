---
"@scalar/helpers": patch
"@scalar/openapi-upgrader": patch
---

Speed up the OpenAPI 3.0 to 3.1 upgrade. Documents without bundled `x-ext` resources are now walked once while carrying the path answers from parent to child, instead of scanning every path three times. A 14.7 MB document upgrades about 3.5 times faster.
