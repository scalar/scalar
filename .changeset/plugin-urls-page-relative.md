---
"@scalar/api-reference": patch
---

Resolve relative `pluginUrls` against the page instead of the API reference bundle. With the bundle on a CDN, a URL like `/plugins/my-plugin.js` used to point at the CDN, or fail to resolve at all, so the plugin never loaded. If you self-host the bundle in a different folder from the page and load a plugin from beside it with a URL like `./my-plugin.js`, use an absolute path or full URL instead.

Unprefixed `.js` and `.mjs` paths also resolve against the page. If an import map uses a bare key like `my-plugin.js`, update the key to `./my-plugin.js` to redirect that page-relative URL.
