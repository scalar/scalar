---
'@scalar/markdown': patch
'@scalar/components': patch
'@scalar/api-reference': patch
---

Keep authored Markdown anchors out of API Reference navigation and bound the work of copying HTML descriptions and tables as Markdown.

Use the same scoped lookup for inline AsyncAPI correlation links. Preserve table cell order and text while avoiding repeated row shifts and sibling scans during Markdown export.
