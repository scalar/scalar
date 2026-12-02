---
"@scalar/api-client": patch
"@scalar/blocks": patch
"@scalar/helpers": patch
"@scalar/snippetz": patch
"@scalar/types": patch
"@scalar/workspace-store": patch
---

Preserve a leading `@` in generated cURL request bodies and support whole-body file upload snippets.

When calling `@scalar/snippetz` directly, pass `postData: { mimeType: 'image/png', text: '', _fileName: 'photo.png' }` to generate a whole-body file upload. Browser JavaScript snippets use a file selected through an HTML file input. For inline bodies, cURL sends a leading `@` in `postData.text` literally.

VS Code REST Client appends CRLF when it includes a file as an entire `multipart/form-data` body. Use the cURL snippet when the file bytes must match exactly.
