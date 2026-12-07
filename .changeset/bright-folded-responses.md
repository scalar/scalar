---
"@scalar/api-client": patch
"@scalar/api-reference": patch
"@scalar/components": patch
"@scalar/highlight": patch
"@scalar/oas-utils": patch
"@scalar/use-codemirror": patch
---

Render read-only API Client responses with ScalarCodeBlock and keep the CodeMirror CSS and HTML modes out of the API Reference bundles.

Render long responses in a viewport and progressively highlight their source, including long multiline tokens. Use the same language highlighting in short and virtualized code blocks. Apply JSON Preview formatting edits in one pass.

Use one Tab stop for code folds and move between them with the Up and Down arrow keys. Fold buttons use the shared keyboard focus color.

Use ScalarCodeBlock with `maxHeight` for bounded API Reference examples and API Client Raw and JSON Preview. Replace imports of ScalarVirtualCodeBlock with ScalarCodeBlock and pass a CSS height limit such as `100vh`.

Use the same code inset and themed line spacing for short and virtualized API Reference examples.

Browser Find and native selection are limited to mounted lines in virtualized code blocks. Use Copy for the complete source.
