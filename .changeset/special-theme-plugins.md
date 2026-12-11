---
'@scalar/themes': minor
'@scalar/schemas': patch
'@scalar/types': patch
'scalar-app': patch
'galaxy-scalar-com': patch
---

Add Hot Dog Day, Pi Day, Programmer’s Day, Valentine’s Day, and Winter Holidays as opt-in API Reference theme plugins. Import each theme from `@scalar/themes/plugins/<slug>` or load its browser module with `pluginUrls`.

Halloween moves from the built-in presets to `@scalar/themes/plugins/halloween`. Keep `theme: 'halloween'` in existing API Reference configurations and register the plugin through `plugins` or `pluginUrls`.
The former `halloweenTheme` CSS export is available as `halloween().themes[0].theme` from the plugin. Scalar App continues to resolve saved Halloween workspaces through the subpath. Galaxy loads the Halloween plugin throughout October in the visitor’s time zone.
