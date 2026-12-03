---
"@scalar/api-reference": patch
"@scalar/workspace-store": patch
---

Fix API Reference links that sent readers to the wrong endpoint when custom slugs collided. Empty custom tag slugs now fall back to the tag name, and operations and webhooks with colliding anchors receive distinct links.
