---
'@scalar/api-client': minor
---

Render the API client modal as a native dialog and let it work inside a shadow root. The `.scalar-container` and `.scalar-app-exit` elements are gone: style the panel with `.scalar-client` and the backdrop with `.scalar-client::backdrop` instead. `.scalar-client--open` is now on the panel itself, so `.scalar-client--open .scalar-client` becomes `.scalar-client[open]`.
