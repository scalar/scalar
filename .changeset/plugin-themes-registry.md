---
"@scalar/api-reference": minor
"@scalar/components": minor
"@scalar/themes": minor
"@scalar/types": minor
"@scalar/schemas": minor
"@scalar/nuxt": patch
"@scalar/docusaurus": patch
---

Plugins can add named themes to the list of available themes with a new `themes` slot. Select one with `theme: '<slug>'`; it renders on top of the default theme in the same layer as the built-in themes, so `customCss` still overrides it, and the developer tools theme picker lists it first. Built-in theme names are reserved, and an unknown `theme` now renders the default theme with a warning instead of being rewritten to `'default'` when the configuration is parsed. `ScalarThemeSwatches` takes an optional `baseCss` for the colors a partial theme leaves out.

Nuxt's bundled palette uses the same theme registry, so a theme selected in `ScalarApiReference` can supply its own colors.

Docusaurus uses its bundled palette by default and lets selected plugin themes supply the palette.
