---
"@scalar/blocks": patch
"@scalar/snippetz": patch
"@scalar/types": patch
"@scalar/workspace-store": patch
---

Preserve a leading `@` in generated cURL request bodies. Generate whole-body file uploads across snippet clients, using the file bytes as the request body.

When calling `@scalar/snippetz` directly, pass `postData: { mimeType: 'image/png', text: '', _fileName: 'photo.png' }` to generate a whole-body file upload. Browser JavaScript snippets use a file selected through an HTML file input. For inline bodies, cURL sends a leading `@` in `postData.text` literally.
