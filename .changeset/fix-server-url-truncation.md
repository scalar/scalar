---
"@scalar/api-client": patch
---

Fix long server URLs pushing the path input off screen in the address bar.

The server URL and path now share a single horizontally-scrollable row. The server dropdown button shows the full URL without truncation, and the path input is always reachable by scrolling.
