---
"@scalar/blocks": patch
"@scalar/snippetz": patch
"@scalar/types": patch
"@scalar/workspace-store": patch
---

Preserve a leading @ in generated cURL request bodies and send intentional file uploads byte for byte.

When calling `@scalar/snippetz` directly, set `postData._fileName` to generate a whole-body cURL file upload. For inline bodies, cURL sends a leading `@` in `postData.text` literally.
