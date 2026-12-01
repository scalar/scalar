---
'@scalar/api-reference': patch
'@scalar/blocks': patch
'@scalar/json-magic': patch
'@scalar/workspace-store': patch
---

Resolve relative OpenAPI documentation links against the document or schema that declares them.

With a known document or schema base, a fragment-only link such as `#section` points into that resource.
In browser embeds, relative description URLs such as `/openapi.json` use the page's base URI. Server-side processing needs an absolute HTTP(S) retrieval URL or a document or schema that declares an absolute HTTP(S) base.
