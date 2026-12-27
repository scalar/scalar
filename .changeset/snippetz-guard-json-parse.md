---
"@scalar/snippetz": patch
---

Handle invalid, empty, or missing JSON request bodies in `js/ofetch`, `node/ofetch`, and `node/undici` snippets instead of throwing a `SyntaxError` from `JSON.parse`.
