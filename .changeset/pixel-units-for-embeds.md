---
"@scalar/agent-chat": patch
"@scalar/api-client": patch
"@scalar/api-reference": patch
"@scalar/blocks": patch
"@scalar/code-highlight": patch
"@scalar/components": patch
"@scalar/highlight": patch
"@scalar/themes": patch
---

Use pixel units instead of rem so embedded references keep their sizes when the host page changes its root font size. Markdown headings no longer scale with the browser's default font-size setting, which keeps them in proportion with body text (browser zoom still scales everything).
