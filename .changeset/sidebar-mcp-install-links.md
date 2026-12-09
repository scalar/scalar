---
'@scalar/api-reference': patch
---

The MCP rows in the sidebar now render when `mcp.name` or `mcp.url` has characters outside Latin-1, such as `銀河 API`. Their Cursor and VS Code links are now built by the same helper as an operation's Open in menu, so the Cursor link percent-encodes its Base64 configuration and a `+` in it is no longer read as a space.
