---
"@scalar/blocks": minor
"@scalar/api-reference": patch
---

Pass a `navigationHref` callback to supply host URLs for OpenAPI response links. Return `undefined` for any target that should appear as plain text. Migrate calls that provided `NAVIGATION_HREF` to the new prop.
