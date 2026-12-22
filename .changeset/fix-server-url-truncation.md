---
"@scalar/api-client": patch
---

Fix domain URL clipped in the Tryout address bar for long server URLs.

The server dropdown trigger button now caps at 40% of the address bar width and truncates with an ellipsis, so the path input always has room to display regardless of how long the server URL is.
