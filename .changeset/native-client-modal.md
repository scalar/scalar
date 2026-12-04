---
'@scalar/api-client': minor
'@scalar/components': minor
---

Render the API client modal as a native dialog and let it work inside a shadow root. The `.scalar-container` and `.scalar-app-exit` elements are gone: style the panel with `.scalar-client` and the backdrop with `.scalar-client::backdrop` instead. `.scalar-client--open` is now on the panel itself, so `.scalar-client--open .scalar-client` becomes `.scalar-client[open]`.

Preserve the Escape keyboard event in client modal close notifications and use the active color scheme for the backdrop in shadow-root references. ScalarDialog emits a dismiss event for dialog-initiated closes.
