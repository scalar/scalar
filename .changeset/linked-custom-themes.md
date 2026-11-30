---
'@scalar/api-reference': minor
'@scalar/client-side-rendering': patch
'@scalar/docusaurus': patch
'@scalar/nuxt': patch
'@scalar/schemas': minor
'@scalar/themes': minor
'@scalar/types': minor
'scalar-fastapi': patch
---

Add `customThemes`, themes loaded from a stylesheet URL and selected with `theme` by their slug. The stylesheet is imported into the `scalar-theme` cascade layer on top of the built-in theme it extends.
