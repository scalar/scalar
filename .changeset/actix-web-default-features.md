---
'scalar_api_reference': patch
---

Let applications choose which Actix Web features to enable when serving Scalar API Reference.

If your app disables Actix Web's default features and uses Unicode character classes such as `\pL` in route patterns, add `features = ["unicode"]` to your app's `actix-web` dependency. This keeps those routes from panicking during registration.
