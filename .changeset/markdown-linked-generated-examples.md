---
'@scalar/openapi-to-markdown': minor
'@scalar/workspace-store': patch
---

Add `schemaReferences.examples: 'generated'` to linked mode. Operation pages then include the response examples the HTML API reference generates, and webhook pages include their payloads, with the HTML's generator options. Long examples are cut to the lines the HTML renders first, and each page has a size budget. Keep nested boolean schemas consistent with the HTML reference. Keep a document's existing `x-original-oas-version` when loading it.
