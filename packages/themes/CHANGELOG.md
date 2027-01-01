# @scalar/themes

## 0.24.1

### Patch Changes

- [#11563](https://github.com/scalar/scalar/pull/11563): Use pixel units instead of rem so embedded references keep their sizes when the host page changes its root font size. Markdown headings no longer scale with the browser's default font-size setting, which keeps them in proportion with body text (browser zoom still scales everything).
- [#11562](https://github.com/scalar/scalar/pull/11562): fix: keep selected text readable in the refreshed presets, including on inverted surfaces like the Send button, with a new `--scalar-selection-background` variable

## 0.24.0

### Minor Changes

- [#11397](https://github.com/scalar/scalar/pull/11397): Add Hot Dog Day, Pi Day, Programmer’s Day, Valentine’s Day, and Winter Holidays as opt-in API Reference theme plugins. Import each theme from `@scalar/themes/plugins/<slug>` or load its browser module with `pluginUrls`.

  Halloween moves from the built-in presets to `@scalar/themes/plugins/halloween`. Keep `theme: 'halloween'` in existing API Reference configurations and register the plugin through `plugins` or `pluginUrls`.
  The former `halloweenTheme` CSS export is available as `halloween().themes[0].theme` from the plugin. Scalar App continues to resolve saved Halloween workspaces through the subpath. Galaxy loads the Halloween plugin throughout October in the visitor’s time zone.

## 0.23.0

### Minor Changes

- [#11352](https://github.com/scalar/scalar/pull/11352): Plugins can add named themes to the list of available themes with a new `themes` slot. Select one with `theme: '<slug>'`; it renders on top of the default theme in the same layer as the built-in themes, so `customCss` still overrides it, and the developer tools theme picker lists it first. Built-in theme names are reserved, and an unknown `theme` now renders the default theme with a warning instead of being rewritten to `'default'` when the configuration is parsed. `ScalarThemeSwatches` takes an optional `baseCss` for the colors a partial theme leaves out.

  Nuxt's bundled palette uses the same theme registry, so a theme selected in `ScalarApiReference` can supply its own colors.

  Docusaurus uses its bundled palette by default. A selected plugin theme follows the site's light and dark setting. In Hono, Next.js, SvelteKit, FastAPI, Django Ninja, and NestJS, plugin themes selected in the developer tools also apply to cards and sidebars.

## 0.22.0

### Minor Changes

- [#11175](https://github.com/scalar/scalar/pull/11175): Use the system font stack and stop loading web fonts. `--scalar-font` and `--scalar-font-code` now default to the platform's own UI and monospace fonts, and the Inter and JetBrains Mono files from fonts.scalar.com are no longer requested. `defaultFonts`, `@scalar/themes/fonts.css` and the `fonts` option of `getThemeStyles` are deprecated and do nothing. A custom theme that names Inter or JetBrains Mono now needs to load that font itself.
- [#11241](https://github.com/scalar/scalar/pull/11241): feat(themes): refresh the palettes of nine presets and remove their hero flares

  `alternate`, `moon`, `purple`, `solarized`, `bluePlanet`, `saturn`, `kepler`, `mars` and `deepSpace` get new light and dark palettes. A palette is a surface, an ink and an accent; the other tones are ink blended into the surface, so the sidebar sits one step under the page, cards one step above it, and links carry the accent. Body text, secondary text, the accent and every method hue reach 4.5:1 on the page, card and sidebar surfaces.

  The decorative hero flares are gone from these nine presets, along with their gradient headings and scroll-driven header backgrounds. The other presets keep theirs. The `.section-flare` elements are still rendered, so custom CSS that styles them keeps working.

### Patch Changes

- [#11243](https://github.com/scalar/scalar/pull/11243): Keep the color mode's `color-scheme` on Scalar elements so an embedded reference no longer switches the host page's color scheme

## 0.21.1

### Patch Changes

- [#11130](https://github.com/scalar/scalar/pull/11130): Update nanoid to version 6 for faster identifier generation while preserving existing identifier formats.

## 0.21.0

### Minor Changes

- [#11126](https://github.com/scalar/scalar/pull/11126): Give syntax highlighting a fuller palette

  Parameters, object members, type names and punctuation now have their own colors, plain code is easier to read, and the colors are adjusted so they stay readable and distinct in light and dark mode. They still come from the active theme's hues.

  The colors live in `@scalar/themes` as `--scalar-code-*` variables named by role (`--scalar-code-keyword`, `--scalar-code-string`, `--scalar-code-parameter` and so on), so a theme or custom stylesheet can set its own syntax colors. The Moon theme sets darker and lighter values to stay readable on its tinted backgrounds.

## 0.20.3

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.
- [#11110](https://github.com/scalar/scalar/pull/11110): Add a `text-auto-contrast-*` Tailwind utility that picks readable black or white text for any background color, and use it for colored badges and the environment color checkmark.

## 0.20.2

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.20.1

### Patch Changes

- [#11011](https://github.com/scalar/scalar/pull/11011): Make Vite configuration imports compatible with the native config loader.

## 0.20.0

### Minor Changes

- [#10781](https://github.com/scalar/scalar/pull/10781): feat: add a Halloween theme preset with a moonlit sky, bats, and pumpkin accents

## 0.19.3

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.

## 0.19.2

### Patch Changes

- [#10608](https://github.com/scalar/scalar/pull/10608): Keep shared component styles from overriding host page body backgrounds and margins, including hosts using CSS layers. Keep full-page body styling in the standalone bundles.
- [#10610](https://github.com/scalar/scalar/pull/10610): Apply base theme tokens and preset defaults inside shadow roots.
- [#10614](https://github.com/scalar/scalar/pull/10614): Clean up lint warnings while preserving runtime behavior, and document intentional schema and type syntax.

## 0.19.1

### Patch Changes

- [#10505](https://github.com/scalar/scalar/pull/10505): Apply formatting and lint compatibility changes for Biome 2.5.15.
- [#10529](https://github.com/scalar/scalar/pull/10529): Align import and export ordering with the Biome checks.
- [#10520](https://github.com/scalar/scalar/pull/10520): Sort imports and exports to satisfy the Biome checks.
- [#10526](https://github.com/scalar/scalar/pull/10526): Align import and export ordering with the repository CI checks.

## 0.19.0

### Minor Changes

- [#10493](https://github.com/scalar/scalar/pull/10493): Floating surfaces now paint their own background, border, and shadow instead of using an absolutely positioned backdrop layer. The `#backdrop` slot on `ScalarDropdown`, `ScalarPopover`, `ScalarListbox`, and `ScalarCombobox` is removed; style the floating element with `class` instead. `ScalarFloatingBackdrop`, `--scalar-lifted-brightness`, and the `brightness-lifted` utility are deprecated in favor of `bg-b-1 dark:bg-b-1.5`. `ScalarFloatingBackdrop` itself now uses the same surface styles, so it no longer clips its slot or draws a real border. A new `inset-shadow-border` utility draws the hairline border so it can stack with `shadow-*` without taking up layout space; Tailwind's default `inset-shadow-*` sizes are reset, matching the other theme namespaces.

## 0.18.1

### Patch Changes

- [#10375](https://github.com/scalar/scalar/pull/10375): Raise muted text, code-string blue and the deprecated schema row to the 4.5:1 text contrast minimum across the shipped themes

  An accessibility audit turned up text that is legible in the default theme but not in several of the presets, which pair the default greys and blues with an off-white page background. Nine presets and four integration themes get a hue-preserving nudge:
  - Light `--scalar-color-2` now clears 4.5:1 on both the page background and the grey card background in every preset. That covers `alternate`, `bluePlanet`, `mars` and `saturn`, which paired the default grey with an off-white page, and `custom-theme-starter`, `deepSpace`, `elysiajs`, `fastify`, `kepler` and `purple`, which copied the default grey and were left behind when the default moved.
  - Light `--scalar-color-blue`, which colours code strings, now clears 4.5:1 on the grey example background in `alternate`, `bluePlanet`, `deepSpace`, `elysiajs`, `fastify`, `kepler` and `moon`, and in the Docusaurus, NestJS, Next.js and SvelteKit themes.
  - Dark `--scalar-color-blue` now clears 4.5:1 in `purple` and `saturn`, and in the Hono and Docusaurus dark themes.
  - Deprecated schema rows no longer fade their contents to 75% opacity, which had dropped their muted text to 3.0:1. The diagonal stripes, the strikethrough on the property name and the Deprecated badge still mark the row.
  - The AsyncAPI send and receive pills blend their label further toward the body text colour, so they read against the tinted fill in every preset but `laserwave`.
  - `--scalar-focus-color` sits further from the accent so a keyboard focus ring clears 3:1 on `--scalar-background-3` as well, which some presets use for the selected sidebar item.

  `laserwave` still misses in light mode, where it reuses its dark accents unchanged; bringing it up is a redesign of the preset rather than a nudge.

- [#10375](https://github.com/scalar/scalar/pull/10375): fix: raise text and focus ring contrast flagged by an accessibility audit

  The default light blue is a touch deeper so code strings and read-only labels meet 4.5:1, the required label darkens in light mode, keyboard focus rings now draw from a new `--scalar-focus-color` token that meets 3:1 against hovered and selected surfaces, and the schema union pipe, Default, Example and Pattern labels use the regular muted text colour.

## 0.18.0

### Minor Changes

- [#10173](https://github.com/scalar/scalar/pull/10173): Support the OpenAPI 3.2 QUERY request method in workspace operations, navigation, server chunks, and request examples.

  Give QUERY a dedicated color tuned to each theme preset in light and dark mode and place it after GET in the method picker. Server chunk extraction also recognizes uppercase method keys while retaining their authored case. QUERY is modeled in the 3.2 schemas only.

### Patch Changes

- [#10074](https://github.com/scalar/scalar/pull/10074): feat(api-reference): the tree schema layout

  The tree layout replaces the bordered card per nesting level and the "Show Child Attributes" pill with the visual grammar of a tree: a continuous rail per depth that hangs from the parent property's text column, and a discrete disclosure control in each expandable property's own gutter. The control is a real button whose accessible name is the property name alone and whose child count rides `aria-describedby`; property descriptions stay visible instead of being swallowed into a button label. Types render as token runs — `array of Planet` instead of `array Planet[]`, with a `$ref` link as the type itself — collapsed objects show a preview of what they hold, short enums render inline in the type position or wrap as chips instead of a row per value, and a `$ref` cycle says `recursive` in its own signature line instead of offering a toggle that descends forever. Rails fade with depth, capped so the deepest ones never wash out into the page. In a narrow container — the same `max-width: 900px` query the sections already use — the indent tightens and the controls shrink, so a deep tree still fits and the outermost control clears the page edge instead of being clipped by it. Collapsed subtrees that were opened once stay reachable with find-in-page via `hidden="until-found"` where the engine supports it, against a budget shared by every tree in the reference, with Safari falling back to unmounting exactly as before.

  Printing temporarily expands the whole tree and restores the reader's expansion state afterwards.

## 0.17.4

### Patch Changes

- [#10026](https://github.com/scalar/scalar/pull/10026): Fix autofilled input text rendering hollow and near-illegible in dark mode. The reset clipped WebKit's autofill background to the glyphs without re-asserting `-webkit-text-fill-color`, so the glyph interiors showed that clipped background instead of the theme colour.

## 0.17.3

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.17.2

### Patch Changes

- [#9737](https://github.com/scalar/scalar/pull/9737): fix: render hairline borders in Firefox on standard-DPI screens

  Firefox rounds the 0.5px `--scalar-border-width` down to zero device pixels on non-retina displays, which makes `shadow-border` outlines invisible. The border width now falls back to 1px in Firefox below retina density, matching what other engines effectively render.

- [#9782](https://github.com/scalar/scalar/pull/9782): Fix the tooltip rendering with a dark background in light mode. The light-mode tooltip tokens were hard-coded to a dark fill with light text, so the tooltip stayed black regardless of the active color mode. They now derive from `--scalar-background-1` and `--scalar-color-1`, so the tooltip follows the theme in both modes.

  The tooltip surface is also polished to match the rest of the system: a standard hairline border and base shadow in both color modes (replacing the dark-mode-only inset border), a large radius, regular font weight, and tighter vertical padding. Horizontal and vertical padding are now separate variables so the placement offset applies to the correct axis.

## 0.17.1

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.17.0

### Minor Changes

- [#9687](https://github.com/scalar/scalar/pull/9687): feat(themes): derive the border radius scale from `--scalar-radius`

  The radius tokens used to be independent, so setting `--scalar-radius: 0` still left rounded corners
  behind on anything using `--scalar-radius-lg`, `--scalar-radius-xl` or `rounded-full`. They now all
  derive from `--scalar-radius`, which means overriding that single variable rescales every corner in the
  interface, and `0` squares it off completely.

  Two new tokens fill out the scale, `--scalar-radius-2xl` (12px) and `--scalar-radius-3xl` (16px), along
  with `--scalar-radius-full` for pills and circles. The matching `rounded-2xl` and `rounded-3xl` Tailwind
  utilities now emit CSS; previously they were silently dropped.

  Every default value is unchanged, so nothing shifts unless you were relying on the old behaviour. If
  your theme sets `--scalar-radius` on its own and expects the larger radii to stay put, set those tokens
  explicitly. Override `--scalar-radius` on `:root`: a custom property substitutes `var()` at the element
  where it is declared, so setting the base further down the tree moves it without moving anything derived
  from it.

- [#9687](https://github.com/scalar/scalar/pull/9687): feat(themes): cap container corners with `--scalar-radius-max`

  A large `--scalar-radius` used to curve tall containers hard enough that they swallowed their own
  content: dropdown panels clipped their last rows, and code blocks rendered as stadiums.

  Every radius token except `--scalar-radius-full` now clamps to a new `--scalar-radius-max`, which
  defaults to `20px`. A new `--scalar-radius-md` gives the base radius the same cap, and is what
  `rounded`, `rounded-md` and form controls now use. Pills and circles are deliberately exempt, so
  avatars, spinners and toggles stay round.

  The reset no longer sets a `border-radius` on `:focus-visible`. It was reshaping the focused element
  rather than its outline, which meant a large theme radius turned bare focus containers into pills the
  moment they were focused. Outlines already follow an element's own corners, so focus rings now match
  whatever shape the element actually has.

  Defaults are unchanged: every default token sits at or below the cap, so nothing moves unless you were
  already setting a very large radius.

## 0.16.3

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.16.2

### Patch Changes

- [#9597](https://github.com/scalar/scalar/pull/9597): Add API Reference UI localization configuration with built-in English, Russian, Spanish, French, German, Simplified Chinese and Arabic translations, including automatic RTL direction for Arabic locales.

  Update the shared theme reset so text inputs align to the logical start by default for RTL documents.

  Add a `mergeObjects` deep-merge helper to `@scalar/helpers`, used by the localization layer to merge translation overrides onto the built-in locale.

## 0.16.1

### Patch Changes

- [#9565](https://github.com/scalar/scalar/pull/9565): Apply the themed placeholder color and font to textarea placeholders so they match input placeholders

## 0.16.0

### Minor Changes

- [#9415](https://github.com/scalar/scalar/pull/9415): Ship the Scalar design-system agent skill with the package.

  `@scalar/themes` now bundles the `scalar-design-system` skill (design tokens, theming, a `@scalar/components` reference, and a Paper design-tool bridge) under `skills/`. Agents do not auto-discover skills inside `node_modules`, so link or copy `node_modules/@scalar/themes/skills/scalar-design-system` into your project's `.claude/skills` to use it.

### Patch Changes

- [#9371](https://github.com/scalar/scalar/pull/9371): Use the correct system fonts when withDefaultFonts is set to false

## 0.15.6

### Patch Changes

- [#9268](https://github.com/scalar/scalar/pull/9268): fix button text color variables to use pure white instead of semi-transparent white in dark themes.

## 0.15.5

### Patch Changes

- [#9211](https://github.com/scalar/scalar/pull/9211): fix(components): add `highlighted` Tailwind variant for Radix menu item highlight state

  Adds a new `highlighted` custom Tailwind variant (matching `[data-highlighted]`) to `@scalar/themes` and uses it in `ScalarDropdownButton` to restore the hover and keyboard-navigation highlight in the workspace and team picker dropdowns.

## 0.15.4

### Patch Changes

- [#9198](https://github.com/scalar/scalar/pull/9198): fix(components): add `highlighted` Tailwind variant for Radix menu item highlight state

  Adds a new `highlighted` custom Tailwind variant (matching `[data-highlighted]`) to `@scalar/themes` and uses it in `ScalarDropdownButton` to restore the hover and keyboard-navigation highlight in the workspace and team picker dropdowns.

## 0.15.3

### Patch Changes

- [#8769](https://github.com/scalar/scalar/pull/8769): feat(themes): add Tailwind v3 transform reset

## 0.15.2

### Patch Changes

- [#8694](https://github.com/scalar/scalar/pull/8694): feat: add padding utilities to scalar themes
- [#8634](https://github.com/scalar/scalar/pull/8634): feat: add saving ui component

## 0.15.1

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.15.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.14.3

### Patch Changes

- [#8315](https://github.com/scalar/scalar/pull/8315): feat(theme): standardize tailwind line height behavior

## 0.14.2

### Patch Changes

- [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

## 0.14.1

### Patch Changes

- [#8276](https://github.com/scalar/scalar/pull/8276): feat(components): standardize form inputs to have a height of 40px

## 0.14.0

### Minor Changes

- [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

## 0.13.26

### Patch Changes

- [#7520](https://github.com/scalar/scalar/pull/7520) [`4ac6227`](https://github.com/scalar/scalar/commit/4ac62278d4205c34a1a302b756ef3632185876cf) Thanks [@hwkr](https://github.com/hwkr)! - feat(themes): apply sidebar variables at the top level

## 0.13.25

### Patch Changes

- [#7458](https://github.com/scalar/scalar/pull/7458) [`35af6bf`](https://github.com/scalar/scalar/commit/35af6bfce4bc4ae3d0fc5783ea36e0165e964361) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: remove `@scalar/types` unused dependency

## 0.13.24

### Patch Changes

- [#7306](https://github.com/scalar/scalar/pull/7306) [`5a108fc`](https://github.com/scalar/scalar/commit/5a108fcbc52ae7957731c23689896ba353b83d3b) Thanks [@hwkr](https://github.com/hwkr)! - feat(components): add ScalarThemeSwatches component

- Updated dependencies [[`44aeef0`](https://github.com/scalar/scalar/commit/44aeef01073801165e339163462378b7b62ff68d), [`cbedfab`](https://github.com/scalar/scalar/commit/cbedfab576502069be27ceacbea145a917214e47), [`cbedfab`](https://github.com/scalar/scalar/commit/cbedfab576502069be27ceacbea145a917214e47)]:
  - @scalar/types@0.5.0

## 0.13.23

### Patch Changes

- Updated dependencies [[`eb022f2`](https://github.com/scalar/scalar/commit/eb022f2c8f93c84a04c0093fefe8a1e05d6ec80d), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461)]:
  - @scalar/types@0.4.0

## 0.13.22

### Patch Changes

- Updated dependencies [f3e17d8]
  - @scalar/types@0.3.2

## 0.13.21

### Patch Changes

- 13dcd89: feat(themes): add text align to global reset
- Updated dependencies [1e01464]
  - @scalar/types@0.3.1

## 0.13.20

### Patch Changes

- Updated dependencies [008a0f3]
  - @scalar/types@0.3.0

## 0.13.19

### Patch Changes

- 0b3c6fa: feat(api-reference): localhost development toolbar

## 0.13.18

### Patch Changes

- Updated dependencies [005fba9]
  - @scalar/types@0.2.16

## 0.13.17

### Patch Changes

- 8f2a2f2: Bump some dependencies to latest

## 0.13.16

### Patch Changes

- Updated dependencies [abe3842]
  - @scalar/types@0.2.15

## 0.13.15

### Patch Changes

- 2b22eab: feat(themes): convert default color 1 to grey scale
- Updated dependencies [792c937]
  - @scalar/types@0.2.14

## 0.13.14

### Patch Changes

- Updated dependencies [50032be]
  - @scalar/types@0.2.13

## 0.13.13

### Patch Changes

- 6c24be9: feat(components): update scalar hotkey design
- Updated dependencies [6a88108]
  - @scalar/types@0.2.12

## 0.13.12

### Patch Changes

- 952f471: fix(themes): don't style <a> in reset only in markdown
- 3c1e3e3: fix: removes a level line height from reset
- Updated dependencies [ccf875a]
- Updated dependencies [94d6d0c]
  - @scalar/types@0.2.11

## 0.13.11

### Patch Changes

- fb62e1b: feat: adds global base style for anchor tag
- Updated dependencies [fb62e1b]
  - @scalar/types@0.2.10

## 0.13.10

### Patch Changes

- 8a67f4f: fix(api-reference): classic layout improvements
- Updated dependencies [591562f]
  - @scalar/types@0.2.9

## 0.13.9

### Patch Changes

- 661c7e9: feat(themes): updates dark/light mode accent on default theme
- Updated dependencies [c10e191]
  - @scalar/types@0.2.8

## 0.13.8

### Patch Changes

- 3fdc2f2: feat(api-reference): unify inconsistent font styles across scalar client and ref, and improve consistency"
- Updated dependencies [ad2e3e6]
  - @scalar/types@0.2.7

## 0.13.7

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/types@0.2.6

## 0.13.6

### Patch Changes

- @scalar/types@0.2.5

## 0.13.5

### Patch Changes

- 4bbbb32: feat(components): add sidebar sections
- Updated dependencies [1468280]
  - @scalar/types@0.2.4

## 0.13.4

### Patch Changes

- ca18c0b: feat(api-reference): update and modernize sidebar design

## 0.13.3

### Patch Changes

- Updated dependencies [221e35f]
  - @scalar/types@0.2.3

## 0.13.2

### Patch Changes

- ba84a3c: fix(themes): add alert color
- 358eb63: fix(api-reference): fix markdown styles pt2
  - @scalar/types@0.2.2

## 0.13.1

### Patch Changes

- 85877aa: fix: handle none theme

## 0.13.0

### Minor Changes

- cad6277: feat(themes)!: migrate to tailwind v4

### Patch Changes

- @scalar/types@0.2.1

## 0.12.1

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/types@0.2.1

## 0.12.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- 5613e40: feat(components): scalar tooltip overhaul
- Updated dependencies [483ca93]
  - @scalar/types@0.2.0

## 0.11.3

### Patch Changes

- Updated dependencies [be8a6ec]
  - @scalar/types@0.1.16

## 0.11.2

### Patch Changes

- 90b773e: feat: updates heading variables
- Updated dependencies [f711ab5]
- Updated dependencies [0222ad4]
- Updated dependencies [cb9428c]
- Updated dependencies [67aa0f4]
  - @scalar/types@0.1.15

## 0.11.1

### Patch Changes

- 8c7bad8: chore: move build tooling to esbuild
- 2157fb4: add font exports back
- Updated dependencies [8c7bad8]
  - @scalar/types@0.1.14

## 0.11.0

### Minor Changes

- e8457cb: Unify themes across scalar. Cleanup interface and remove CJS build.

### Patch Changes

- Updated dependencies [e8457cb]
  - @scalar/types@0.1.13

## 0.10.4

### Patch Changes

- Updated dependencies [62c4ce3]
  - @scalar/types@0.1.12

## 0.10.3

### Patch Changes

- Updated dependencies [eb4854d]
  - @scalar/types@0.1.11

## 0.10.2

### Patch Changes

- @scalar/types@0.1.10

## 0.10.1

### Patch Changes

- Updated dependencies [17e7d02]
  - @scalar/types@0.1.9

## 0.10.0

### Minor Changes

- feaa314: feat(themes): add laserwave theme

### Patch Changes

- Updated dependencies [feaa314]
  - @scalar/types@0.1.8

## 0.9.86

### Patch Changes

- Updated dependencies [9def02e]
- Updated dependencies [3745d77]
  - @scalar/types@0.1.7

## 0.9.85

### Patch Changes

- 8720ae7: fix(themes): update font size 1 to be 21px

## 0.9.84

### Patch Changes

- Updated dependencies [3783345]
  - @scalar/types@0.1.6

## 0.9.83

### Patch Changes

- Updated dependencies [e09dab3]
- Updated dependencies [04e27a1]
  - @scalar/types@0.1.5

## 0.9.82

### Patch Changes

- Updated dependencies [8efedf3]
- Updated dependencies [82a4ba8]
- Updated dependencies [57feba6]
  - @scalar/types@0.1.4

## 0.9.81

### Patch Changes

- Updated dependencies [543a16c]
- Updated dependencies [57e96a0]
  - @scalar/types@0.1.3

## 0.9.80

### Patch Changes

- Updated dependencies [7a8965c]
- Updated dependencies [49dffff]
  - @scalar/types@0.1.2

## 0.9.79

### Patch Changes

- Updated dependencies [39c0f47]
  - @scalar/types@0.1.1

## 0.9.78

### Patch Changes

- 1437882: feat(components): create ScalarTextInput and ScalarTextArea
- e00fa7e: feat(api-reference): add p3 color support to default scalar theme
- 632978d: fix(themes): hide summary caret in reset

## 0.9.77

### Patch Changes

- Updated dependencies [5f9a8a2]
  - @scalar/types@0.1.0

## 0.9.76

### Patch Changes

- Updated dependencies [fc6a45e]
  - @scalar/types@0.0.41

## 0.9.75

### Patch Changes

- Updated dependencies [4d03e0f]
  - @scalar/types@0.0.40

## 0.9.74

### Patch Changes

- Updated dependencies [bab7990]
- Updated dependencies [2c621d4]
  - @scalar/types@0.0.39

## 0.9.73

### Patch Changes

- Updated dependencies [7f1a40e]
  - @scalar/types@0.0.38

## 0.9.72

### Patch Changes

- 89d8b75: feat: new ApiReferenceConfiguration type
- Updated dependencies [89d8b75]
- Updated dependencies [8a04b8d]
  - @scalar/types@0.0.37

## 0.9.71

### Patch Changes

- 0d4520f: fix(themes): improve how we handle zoomed in screens

## 0.9.70

### Patch Changes

- Updated dependencies [4db5161]
  - @scalar/types@0.0.36

## 0.9.69

### Patch Changes

- c9a8fd8: feat(components): add sidebar nesting indicator lines
- 9251b22: feat(themes): add font-sans for default scalar font
- 8d9a2c0: feat: updates danger variable + add background alert variable
- Updated dependencies [946a5df]
- Updated dependencies [cf14cbb]
  - @scalar/types@0.0.35

## 0.9.68

### Patch Changes

- e47a698: feat: updates danger variable + add background alert variable
  - @scalar/types@0.0.34

## 0.9.67

### Patch Changes

- fa6afe8: chore: code formatting
- Updated dependencies [54fdfcb]
- Updated dependencies [fa6afe8]
  - @scalar/types@0.0.33

## 0.9.66

### Patch Changes

- Updated dependencies [f500435]
- Updated dependencies [b5727ef]
- Updated dependencies [34e6f52]
- Updated dependencies [f2b082a]
  - @scalar/types@0.0.32

## 0.9.65

### Patch Changes

- Updated dependencies [a30e7cc]
  - @scalar/types@0.0.31

## 0.9.64

### Patch Changes

- @scalar/types@0.0.30

## 0.9.63

### Patch Changes

- 51f3177: fix: removes inset from box shadow variable
- Updated dependencies [be34e7d]
  - @scalar/types@0.0.29

## 0.9.62

### Patch Changes

- 776a4e2: docs(themes): update themes readme
- 2ed681b: feat: adds reset outline offset for button
- 4f12fe4: feat(themes): add scalar danger color
- Updated dependencies [702c386]
- Updated dependencies [f1f39b0]
  - @scalar/types@0.0.28

## 0.9.61

### Patch Changes

- Updated dependencies [b552db5]
  - @scalar/types@0.0.27

## 0.9.60

### Patch Changes

- e866487: feat(components): create dark light toggle components
- Updated dependencies [60cd6f1]
- Updated dependencies [60cd6f1]
  - @scalar/types@0.0.26

## 0.9.59

### Patch Changes

- 7b4ab2c: feat(components): make ScalarMenu into a dropdown
  - @scalar/types@0.0.25

## 0.9.58

### Patch Changes

- 6407b2b: feat(api-reference): extend font weights for links and sidebar items

## 0.9.57

### Patch Changes

- Updated dependencies [c263aaf]
  - @scalar/types@0.0.25

## 0.9.56

### Patch Changes

- 23daedd: feat(components): create ScalarHeader component

## 0.9.55

### Patch Changes

- Updated dependencies [fbef0c3]
  - @scalar/types@0.0.24

## 0.9.54

### Patch Changes

- Updated dependencies [c2f5f08]
  - @scalar/types@0.0.23

## 0.9.53

### Patch Changes

- Updated dependencies [baaad1c]
- Updated dependencies [c984ac8]
  - @scalar/types@0.0.22

## 0.9.52

### Patch Changes

- 1fa0d20: feat(themes): add commonjs export for themes

## 0.9.51

### Patch Changes

- 91123e8: chore: export each theme individually for easier access
- Updated dependencies [9d23f95]
  - @scalar/types@0.0.21

## 0.9.50

### Patch Changes

- 1b06f64: fix(api-reference): conflicting styles with bulma, galaxy bug on docs

## 0.9.49

### Patch Changes

- d379b81: feat(themes): expose tailwind preset as js not just ts
- f67c3bc: feat: add framework themes
- Updated dependencies [f67c3bc]
  - @scalar/types@0.0.20

## 0.9.48

### Patch Changes

- 0c07766: fix: sets selection style properly"

## 0.9.47

### Patch Changes

- a40999d: chore: added type safety rule noUncheckedIndexedAccess
  - @scalar/types@0.0.19

## 0.9.46

### Patch Changes

- @scalar/types@0.0.19

## 0.9.45

### Patch Changes

- bb3dc9d: fix(api-reference): improve endpoint and tag accessibility
- Updated dependencies [fb798c8]
  - @scalar/types@0.0.18

## 0.9.44

### Patch Changes

- ad12c56: (style)api-client: fix client border bottom colors

## 0.9.43

### Patch Changes

- 197e3ae: (style)api-client: make input styles more consistent

## 0.9.42

### Patch Changes

- 2456afa: fix: remove theme selection as it was breaking on external sites

## 0.9.41

### Patch Changes

- @scalar/types@0.0.17

## 0.9.40

### Patch Changes

- 6bbb815: fix(api-reference): search modal a11y improvements

## 0.9.39

### Patch Changes

- 4722da1: fix(themes): remove vendor prefixes for input placeholder

## 0.9.38

### Patch Changes

- 4b8b611: fix: removes focus visible style from reset
- Updated dependencies [dbbe38f]
  - @scalar/types@0.0.16

## 0.9.37

### Patch Changes

- @scalar/types@0.0.15

## 0.9.36

### Patch Changes

- d02d70c: style: updates border color presets
- Updated dependencies [e911047]
  - @scalar/types@0.0.14

## 0.9.35

### Patch Changes

- b26144c: fix(themes): remove variables from theme layer and move selection to default (base) theme

## 0.9.34

### Patch Changes

- Updated dependencies [9dc2ab7]
  - @scalar/types@0.0.13

## 0.9.33

### Patch Changes

- 1026d81: feat: adds themes high contrast selection
- 07b5439: feat: enhances command palette navigation and style
- Updated dependencies [8f12149]
  - @scalar/types@0.0.12

## 0.9.32

### Patch Changes

- f961940: chore: add @scalar/types to dependency for ThemeId type
- Updated dependencies [f961940]
  - @scalar/types@0.0.11

## 0.9.31

### Patch Changes

- 7beeef3: fix: modal dark mode bg

## 0.9.30

### Patch Changes

- 121bc7e: chore: update lint, prettier and format theme

## 0.9.29

### Patch Changes

- c577cde: feat(themes): make base dark mode colors opaque

## 0.9.28

### Patch Changes

- 80a3c46: fix(theme): add SSR check to obtrusive scroll check

## 0.9.27

### Patch Changes

- bb13304: fix(themes): remove obtrusive scrollbar test after testing

## 0.9.26

### Patch Changes

- abb8ddd: fix(themes): always show obtrusive scrollbars

## 0.9.25

### Patch Changes

- 78db8f5: feat: use new @scalar/types package

## 0.9.24

### Patch Changes

- 298f7c4: fix(themes): restrict flare overflow for themes

## 0.9.23

### Patch Changes

- c450bb3: fix: scalar api ref use scalar-border-width

## 0.9.22

### Patch Changes

- 60e63d3: fix(themes): sets a default for scalar brightness filters

## 0.9.21

### Patch Changes

- faf3ed9: fix: style updates to client app

## 0.9.20

### Patch Changes

- 425dc83: fix(api-client): rebuild address bar history with grid

## 0.9.19

### Patch Changes

- 3a6effa: feat(api-client): add response previews

## 0.9.18

### Patch Changes

- c1ada84: feat(api-client): add the ability to delete and rename folders and collections

## 0.9.17

### Patch Changes

- de25d01: feat(api-client): add the ability to delete and rename folders and collections

## 0.9.16

### Patch Changes

- a5f3a84: feat(components): create combo box component

## 0.9.15

### Patch Changes

- 5e060b1: fix: don’t minify the CSS

## 0.9.14

### Patch Changes

- 96e7106: fix: switch from font-size unset to inherit

## 0.9.13

### Patch Changes

- 618285e: feat: add localStorage syncing to client app

## 0.9.12

### Patch Changes

- f1b5390: fix: remove tailwind preflight from api client app

## 0.9.11

### Patch Changes

- 4250fe2: fix: build tailwind preset with vite before exporting

## 0.9.10

### Patch Changes

- cdfb8c5: feat: focus visible outline style

## 0.9.9

### Patch Changes

- 3b83b82: fix: empty html response show theme background

## 0.9.8

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5

## 0.9.7

### Patch Changes

- 3b53db5: style(client-app): new authentication UI

## 0.9.6

### Patch Changes

- e88a2c2: refactor(themes): internalize tailwind pixel preset

## 0.9.5

### Patch Changes

- 5e92eab: feat(#doc-1996): themes css exports

## 0.9.4

### Patch Changes

- 2ca1af2: fix: kepler theme darkmode

## 0.9.3

### Patch Changes

- 0fae180: chore: move client app to use @scalar/themes tailwind preset

## 0.9.2

### Patch Changes

- a2cb3c3: Migrate away from unintended peer dependencies

## 0.9.1

### Patch Changes

- e0fc110: chore: patch bump all package

## 0.9.0

### Minor Changes

- 7f8ef74: chore: remove aliasing

### Patch Changes

- 8494349: Migrate to highlightjs based syntax highlighting
- b38c7ed: Update build configs to a standardized format
- 6fbb57e: feat: release all the packages

## 0.8.2

### Patch Changes

- 55e01dd: fix: copy fonts to dist directory

## 0.8.1

### Patch Changes

- db7864a: feat: self host fonts on scalar cdn

## 0.8.0

### Minor Changes

- 7d3bc16: feat: css files must be explicitly imported, check the docs
- 7d3bc16: BREAKING CHANGE: css must now be explicitly imported, see docs for more details

### Patch Changes

- a839889: fix: also use cascade layers for CSS reset to avoid overriding tailwind

## 0.7.11

### Patch Changes

- 69a617c: fix: remove yellow/blue autofill indicator

## 0.7.10

### Patch Changes

- 1ce9661: feat: intro cards redesign

## 0.7.9

### Patch Changes

- 45dc04b: fix: can’t release packages

## 0.7.8

### Patch Changes

- 05e2e27: chore: add provenance statement

## 0.7.7

### Patch Changes

- d4fa19b: feat: allow multiple configs for nuxt

## 0.7.6

### Patch Changes

- 0a77380: fix: don't minify theme css

## 0.7.5

### Patch Changes

- 2700c5c: feat: separate google fonts from theme, add withDefaultFonts setting

## 0.7.4

### Patch Changes

- 86d1363: refactor: remove @layer from base theme files

## 0.7.3

### Patch Changes

- 4d31b19: refactor: move theme labels to @scalar/themes

## 0.7.2

### Patch Changes

- 85a0074: fix: hotfix integration fonts

## 0.7.1

### Patch Changes

- d77acdd: fix: missing css font

## 0.7.0

### Minor Changes

- 0e64a36: refactor: rename all --theme-_ variables to --scalar-_

### Patch Changes

- 22f2858: chore: ran syncpack to update packages

## 0.6.7

### Patch Changes

- d70bda7: fix: text decoration targetting in themes + unused css in themes

## 0.6.6

### Patch Changes

- 5b83e30: fix: put border indents in proper file
- ae193a8: feat: sidebar border indents + theme polish

## 0.6.5

### Patch Changes

- 0c5e22c: fix: section flare if position fixed

## 0.6.4

### Patch Changes

- 68cda2b: feat: add x-tagGroups in sidebar

## 0.6.3

### Patch Changes

- 897990b: fix: mobile backgrounds for mars and blueplanet

## 0.6.2

### Patch Changes

- ddc9b17: fix: re-added moving the components css into js so importing the css file is no longer needed
- 775646a: fix: removed extra copy of vue from themes and some dependencies
- ef3a015: chore: update to typescript 5.4

## 0.6.1

### Patch Changes

- 4ef178f: fix: define color-scheme to improve request client selector readability

## 0.6.0

### Minor Changes

- ad2b95a: fix: scope scrollbar styles
- ad2b95a: refactor: move reset component to themes package

## 0.5.10

### Patch Changes

- 51acf2c: fix: sidebar theme precedence and remove unused OSS variables

## 0.5.9

### Patch Changes

- c103201: fix: polish sidebar
- d2728c8: fix: theme fixes

## 0.5.8

### Patch Changes

- 1669b27: chore: update dependencies

## 0.5.7

### Patch Changes

- c6b95ca: chore: upgrade from Vite 4 to Vite 5

## 0.5.6

### Patch Changes

- 5b3f7d9: fix: updated scroll region padding to for chrome update

## 0.5.5

### Patch Changes

- 92a8b9f: chore: update dependencies

## 0.5.4

### Patch Changes

- 81543f42: chore: add support for Node 18

## 0.5.3

### Patch Changes

- 5ca138ee: - Removed activeBreadCrumb from api-client as its available in the slot
  - Centralized navigation logic
  - use proper anchor navigation instead of scrollIntoView, it will also be saved to history
  - scrolling down will open the next section

## 0.5.2

### Patch Changes

- 6d777194: feat: release themes

## 0.5.1

### Patch Changes

- a1319e8b: Switched internal component library to use ScalarComponents instead

## 0.5.0

### Minor Changes

- f38bb61: chore: remove swagger editor tabs

## 0.4.2

### Patch Changes

- c3b215f: chore: no pinned peer dependency versions

## 0.4.1

### Patch Changes

- 55246e5: chore: rewrite all package.jsons (including their prod, dev and peer dependency requirements)

## 0.4.0

### Minor Changes

- fd38deb0: Add mobile menu and breadcrumbs

## 0.3.11

### Patch Changes

- af4ec8d3: update discord links

## 0.3.10

### Patch Changes

- 1cbcabd7: lots of amazing fixes from when we missed last patch

## 0.3.9

### Patch Changes

- eb0c3201: Lot's of small things + bigger temp fix for the multi content cards

## 0.3.8

### Patch Changes

- 46142c0a: reference theme fixes

## 0.3.7

### Patch Changes

- 1d02c811: fix: use ?inline imports for CSS files

## 0.3.6

### Patch Changes

- b76f4d1e: Reference search + some app hover states

## 0.3.5

### Patch Changes

- 4985562c: polish codemirror theme colors

## 0.3.4

### Patch Changes

- cd5f2685: codemirror colors + font fixes throughout app

## 0.3.3

### Patch Changes

- 048555c6: feat: add CHANGELOG.md to the package

## 0.3.2

### Patch Changes

- 75a69ba7: feat: add `theme` prop and improve theme support
- 75a69ba7: refactor: rename @scalar/default-theme to @scalar/themes, add more themes

## 0.3.1

### Patch Changes

- b184bdf2: codemirror themeing and other theme fixes
- addd9fa2: feat: use `default` prefix for all CSS variables

## 0.3.0

### Minor Changes

- 87fda5af: chore: update dependencies

### Patch Changes

- ef080a26: chore: format package.json

## 0.2.1

### Patch Changes

- 10498d9d: chore: add README
- 494083a0: add more information to the package.json

## 0.2.0

### Minor Changes

- 5057e213: make npm packages public :-)

## 0.1.1

### Patch Changes

- de4ff38: feat: add a new @scalar/themes package to import the variables and custom scrollbar CSS
