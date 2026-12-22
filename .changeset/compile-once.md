---
'@scalar/highlight': patch
---

Compile a grammar once when it is passed as an object, so `highlight(code, grammar)` no longer recompiles it on every call.
