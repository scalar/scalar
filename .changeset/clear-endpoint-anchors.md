---
"@scalar/api-reference": patch
"@scalar/workspace-store": patch
---

Fix API Reference links that sent readers to the wrong endpoint when slugs collided. Every colliding operation or webhook gets a stable suffix, so update bookmarks that used the shared anchor.

An empty custom tag slug now falls back to the tag name. Every tagged endpoint URL in that configuration includes the tag segment, even when the endpoint slug is unique. Update existing bookmarks, for example from `#tag/list` to `#tag/accounts/list`.

Schemas whose `x-tags` name an undeclared navigation tag now appear in the sidebar under that tag, even when the tag contains only models.
