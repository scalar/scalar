---
"@scalar/blocks": minor
"@scalar/api-reference": patch
---

OpenAPI response links use workspace navigation events. Standalone Operation blocks can send the target operation's navigation ID to a host event bus.

Hosts that supplied `NAVIGATION_HREF` can handle response-link actions through the existing `scroll-to:nav-item` workspace event. Hosts rendering `Content` directly can pass `navigationHref` to preserve native URLs for operation lists and AsyncAPI replies.
