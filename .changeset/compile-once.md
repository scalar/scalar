---
'@scalar/highlight': patch
---

Compile a grammar once when it is passed as an object, so `highlight(code, grammar)` no longer recompiles it on every call. Changes made to a grammar object after its first use may now be ignored, so pass a new object instead. An alias claimed by a newer language also stays with it when the older one is used.
