---
'@scalar/highlight': patch
---

Stop coloring `type`, `get`, `set`, `from`, `module` and `namespace` as keywords in JavaScript and TypeScript when they are ordinary variables, as in `on(type, handler)`, `set.add(x)` or `module.exports`.
