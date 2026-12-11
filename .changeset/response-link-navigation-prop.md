---
"@scalar/blocks": minor
"@scalar/api-reference": patch
---

Supply host URLs for OpenAPI response links with the `NAVIGATION_URLS` provider from `@scalar/blocks/operation`. The map uses generated navigation IDs as keys and is shared with the host's sidebar. Omit a target to display it as plain text. Pass `onResponseLinkNavigate` to handle ordinary clicks in the host router. Inline model names also use the shared URL map when a model has a host URL. Migrate custom hosts from `NAVIGATION_HREF` to the URL map.
