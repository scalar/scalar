---
'@scalar/markdown': minor
'@scalar/openapi-to-markdown': patch
'@scalar/asyncapi-to-markdown': patch
---

feat: convert Markdown without unified, remark, rehype or parse5

Copy as Markdown uses the parser and HTML tokenizer from `htmlFromMarkdown` through `@scalar/markdown/convert`, with a port of `mdast-util-to-markdown` for serializing. The package root keeps its existing conversion APIs. The API Reference's `standalone.js` gets smaller because the clipboard path can use the new converters. Reference-style links in copied descriptions become inline links, line endings are always LF, short table rows are filled to the header's width, and emphasis is written so that it parses back as emphasis.

The copied Markdown also no longer contains raw HTML or links where the old serializer let escaped text through: code blocks inside HTML table cells, emphasis or headings, text before the first item of an HTML list, inline code values with blank lines, empty and adjacent code spans, link URLs that start with `<`, upper case `HTTPS://` text, and link text that a table or nested list in a tight list cut off.

Keep escaped checkbox markers as literal text while preserving task lists. Preserve links inside Markdown table cells and use fenced text when a table reaches the conversion or formatting budget or a pipe would change the backslashes in a code example.
