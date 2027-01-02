---
'@scalar/workspace-store': patch
---

Keep optional properties out of generated examples when only an unselected `oneOf` alternative that lists `required` asks for them, so the example matches exactly one alternative.
