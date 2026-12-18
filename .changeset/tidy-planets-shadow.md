---
"@scalar/api-reference": minor
"@scalar/api-client": patch
"@scalar/components": patch
"@scalar/use-hooks": patch
---

Add a `component.js` bundle registering `<scalar-api-reference>` with shadow-root styles and navigation.

Share the embedded reference’s saved color mode with its host and support a reactive forced theme, including in Ask AI settings.

Keep request editor padding and focus styles consistent inside the embedded API Client.

Scope the Search shortcut to the embedded reference. Move focus into the embedded API Client when it opens and restore focus to Test Request when it closes.
