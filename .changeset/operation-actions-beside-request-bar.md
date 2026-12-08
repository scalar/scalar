---
'@scalar/api-reference': minor
'@scalar/blocks': minor
'@scalar/types': patch
---

Move an operation's row of actions beside its request bar in the modern layout, with the request example under it. The row stays in view with the bar while the operation scrolls. It reads: the author badges and the authentication label, a line, then Open in and the rest of the actions as icons with tooltips. The authentication label is as tall as the icons, lights up under the pointer as they do, and keeps the same room on both sides of the line. Badges that do not fit wrap under the actions, which stay level with the bar. In one column the row sits above the title, and on a phone Open in leaves the row so it keeps to one line.

- **Open in** opens the operation in ChatGPT, Claude, Perplexity, Grok or Cursor, with a prompt that points the app at the OpenAPI document. It shows when the document was loaded from an address those apps can reach, so not for inline content, a document on localhost or a private network, or an address that carries a user name or password. Its menu takes the language and direction of the reference.
- With `mcp.url` configured, a button copies the URL of the MCP server and says so when the copy fails, and the Open in menu installs the server in Cursor or VS Code.
- Ask AI is an icon that opens a field across the whole row.
- Copy as Markdown is an icon. Its accessible name stays "Copy as Markdown", and "Copied" is announced beside it.

The request example starts a little higher, so the title of its card lines up with the first line of the description beside it. Content that scrolls under the bar and the row fades out on an eased curve, and the bar writes its path with the spacing of the API Client's address bar, so the path no longer shifts as the bar grows into the client. The authentication details open in full from a row that wraps or sits above the title, over the title and the bar.

The `actions` slot of an operation still replaces the copy control, and with it Open in and the MCP button. The shared renderer in `@scalar/blocks` takes Open in, Ask AI and the MCP button from its host through the `openIn`, `askAgent` and `copyMcpUrl` slots, so the Operation block on its own offers Copy as Markdown. New optional translation keys: `actions.openIn`, `actions.openInApp`, `mcp.copyUrl`, `mcp.copyUrlFailed` and `mcp.installIn`.

Selecting an operation under a bar registered by the host page no longer leaves a sliver of its heading under that bar when the page falls between two pixels.
