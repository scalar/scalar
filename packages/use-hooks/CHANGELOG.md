# @scalar/use-hooks

## 0.5.8

### Patch Changes

- [#10589](https://github.com/scalar/scalar/pull/10589): Add a `component.js` bundle registering `<scalar-api-reference>` with shadow-root styles and navigation.

  Share the embedded reference’s saved color mode with its host and support a reactive forced theme, including in Ask AI settings.

  Keep request editor padding and focus styles consistent inside the embedded API Client.

  Scope the Search shortcut to the embedded reference. Move focus into the embedded API Client when it opens and restore focus to Test Request when it closes.

## 0.5.7

No changes in this release.

## 0.5.6

No changes in this release.

## 0.5.5

No changes in this release.

## 0.5.4

### Patch Changes

- [#11387](https://github.com/scalar/scalar/pull/11387): Apply the color mode inside the shadow root when the API reference is embedded in one, instead of on the host page's body. Popups render inside the themed element too. The Explore Scalar booking calendar no longer turns dark on a light page with code samples.
- [#11352](https://github.com/scalar/scalar/pull/11352): Plugins can add named themes to the list of available themes with a new `themes` slot. Select one with `theme: '<slug>'`; it renders on top of the default theme in the same layer as the built-in themes, so `customCss` still overrides it, and the developer tools theme picker lists it first. Built-in theme names are reserved, and an unknown `theme` now renders the default theme with a warning instead of being rewritten to `'default'` when the configuration is parsed. `ScalarThemeSwatches` takes an optional `baseCss` for the colors a partial theme leaves out.

  Nuxt's bundled palette uses the same theme registry, so a theme selected in `ScalarApiReference` can supply its own colors.

  Docusaurus uses its bundled palette by default. A selected plugin theme follows the site's light and dark setting. In Hono, Next.js, SvelteKit, FastAPI, Django Ninja, and NestJS, plugin themes selected in the developer tools also apply to cards and sidebars.

## 0.5.3

No changes in this release.

## 0.5.2

No changes in this release.

## 0.5.1

No changes in this release.

## 0.5.0

### Minor Changes

- [#11169](https://github.com/scalar/scalar/pull/11169): Add `useDocumentRoot` (`@scalar/use-hooks/useDocumentRoot`) and the `isShadowRoot` and `getActiveElement` DOM helpers, so components can find the DOM root they render into, including shadow roots

### Patch Changes

- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.

## 0.4.29

No changes in this release.

## 0.4.28

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.

## 0.4.27

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.4.26

No changes in this release.

## 0.4.25

No changes in this release.

## 0.4.24

## 0.4.23

## 0.4.22

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.

## 0.4.21

## 0.4.20

### Patch Changes

- [#10559](https://github.com/scalar/scalar/pull/10559): Clean up Biome warnings in package code and tests. Handle rejected debounced callbacks and await streaming writes.
- [#10529](https://github.com/scalar/scalar/pull/10529): Align import and export ordering with the Biome checks.
- [#10520](https://github.com/scalar/scalar/pull/10520): Sort imports and exports to satisfy the Biome checks.
- [#10526](https://github.com/scalar/scalar/pull/10526): Align import and export ordering with the repository CI checks.

## 0.4.19

### Patch Changes

- [#10493](https://github.com/scalar/scalar/pull/10493): Floating surfaces now paint their own background, border, and shadow instead of using an absolutely positioned backdrop layer. The `#backdrop` slot on `ScalarDropdown`, `ScalarPopover`, `ScalarListbox`, and `ScalarCombobox` is removed; style the floating element with `class` instead. `ScalarFloatingBackdrop`, `--scalar-lifted-brightness`, and the `brightness-lifted` utility are deprecated in favor of `bg-b-1 dark:bg-b-1.5`. `ScalarFloatingBackdrop` itself now uses the same surface styles, so it no longer clips its slot or draws a real border. A new `inset-shadow-border` utility draws the hairline border so it can stack with `shadow-*` without taking up layout space; Tailwind's default `inset-shadow-*` sizes are reset, matching the other theme namespaces.

## 0.4.18

## 0.4.17

## 0.4.16

## 0.4.15

## 0.4.14

## 0.4.13

## 0.4.12

## 0.4.11

### Patch Changes

- [#10058](https://github.com/scalar/scalar/pull/10058): feat(helpers): add applyColorMode and the DarkLightMode type, and use them from useColorMode

## 0.4.10

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.4.9

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.4.8

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.4.7

### Patch Changes

- [#9540](https://github.com/scalar/scalar/pull/9540): Fix an SSR hydration mismatch in the color-mode toggle: the system preference is now resolved after mount so the first client render matches the server.

## 0.4.6

## 0.4.5

### Patch Changes

- [#9211](https://github.com/scalar/scalar/pull/9211): chore: remove zod

## 0.4.4

### Patch Changes

- [#8844](https://github.com/scalar/scalar/pull/8844): chore: remove zod

## 0.4.3

## 0.4.2

### Patch Changes

- [#8694](https://github.com/scalar/scalar/pull/8694): feat: add padding utilities to scalar themes

## 0.4.1

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.4.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/use-toasts@0.10.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.3.7

### Patch Changes

- [#7977](https://github.com/scalar/scalar/pull/7977): chore(use-hooks): update tailwind merge to v3.4.0

## 0.3.6

### Patch Changes

- [#7678](https://github.com/scalar/scalar/pull/7678): feat: added object stringification to useClipboard

## 0.3.5

### Patch Changes

- [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

## 0.3.4

### Patch Changes

- [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

## 0.3.3

### Patch Changes

- [#7506](https://github.com/scalar/scalar/pull/7506) [`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: use caret version for `zod`

## 0.3.2

### Patch Changes

- [#7478](https://github.com/scalar/scalar/pull/7478) [`cc4de25`](https://github.com/scalar/scalar/commit/cc4de2587b36f0d169b01c1bf312ba91b67e3e0c) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: remove emtpy index file from exports

## 0.3.1

### Patch Changes

- Updated dependencies [[`ea13cd2`](https://github.com/scalar/scalar/commit/ea13cd2a44ff1ba7f19abcfcad1e51c9e7a0b75d), [`ea13cd2`](https://github.com/scalar/scalar/commit/ea13cd2a44ff1ba7f19abcfcad1e51c9e7a0b75d)]:
  - @scalar/use-toasts@0.9.1

## 0.3.0

### Minor Changes

- [#7199](https://github.com/scalar/scalar/pull/7199) [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0) Thanks [@marcalexiei](https://github.com/marcalexiei)! - feat: update vue to 3.5.21

### Patch Changes

- [#7144](https://github.com/scalar/scalar/pull/7144) [`6a090a2`](https://github.com/scalar/scalar/commit/6a090a2e07ef961c56041c85ee9786180437593a) Thanks [@hwkr](https://github.com/hwkr)! - feat(useBindCx): add support for style attr

- [#7094](https://github.com/scalar/scalar/pull/7094) [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461) Thanks [@geoffgscott](https://github.com/geoffgscott)! - Migrate to workspace store as primary source of truth.

- Updated dependencies [[`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0)]:
  - @scalar/use-toasts@0.9.0

## 0.2.5

### Patch Changes

- 8f2a2f2: Bump some dependencies to latest

## 0.2.4

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
  - @scalar/use-toasts@0.8.0

## 0.2.3

### Patch Changes

- 4bbbb32: feat(components): add sidebar sections

## 0.2.2

### Patch Changes

- cad6277: feat(themes)!: migrate to tailwind v4
  - @scalar/use-toasts@0.8.0

## 0.2.1

### Patch Changes

- @scalar/themes@0.12.1

## 0.2.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- Updated dependencies [5613e40]
- Updated dependencies [483ca93]
  - @scalar/themes@0.12.0
  - @scalar/use-toasts@0.8.0

## 0.1.50

### Patch Changes

- @scalar/themes@0.11.3

## 0.1.49

### Patch Changes

- Updated dependencies [90b773e]
  - @scalar/themes@0.11.2

## 0.1.48

### Patch Changes

- 8c7bad8: chore: move build tooling to esbuild
- Updated dependencies [8c7bad8]
- Updated dependencies [2157fb4]
  - @scalar/use-toasts@0.7.10
  - @scalar/themes@0.11.1

## 0.1.47

### Patch Changes

- Updated dependencies [e8457cb]
  - @scalar/themes@0.11.0

## 0.1.46

### Patch Changes

- @scalar/themes@0.10.4
- @scalar/use-toasts@0.7.9

## 0.1.45

### Patch Changes

- @scalar/themes@0.10.3

## 0.1.44

### Patch Changes

- @scalar/themes@0.10.2

## 0.1.43

### Patch Changes

- 2b61d8e: docs(icons): update docs and storybook
  - @scalar/themes@0.10.1

## 0.1.42

### Patch Changes

- 363276e: feat(icons): add Phosphor icons to @scalar/icons

## 0.1.41

### Patch Changes

- Updated dependencies [feaa314]
  - @scalar/themes@0.10.0

## 0.1.40

### Patch Changes

- @scalar/themes@0.9.86

## 0.1.39

### Patch Changes

- Updated dependencies [8720ae7]
  - @scalar/themes@0.9.85

## 0.1.38

### Patch Changes

- @scalar/themes@0.9.84

## 0.1.37

### Patch Changes

- @scalar/themes@0.9.83

## 0.1.36

### Patch Changes

- @scalar/themes@0.9.82

## 0.1.35

### Patch Changes

- @scalar/themes@0.9.81

## 0.1.34

### Patch Changes

- @scalar/themes@0.9.80

## 0.1.33

### Patch Changes

- @scalar/themes@0.9.79

## 0.1.32

### Patch Changes

- Updated dependencies [1437882]
- Updated dependencies [e00fa7e]
- Updated dependencies [632978d]
  - @scalar/themes@0.9.78

## 0.1.31

### Patch Changes

- @scalar/themes@0.9.77

## 0.1.30

### Patch Changes

- @scalar/themes@0.9.76

## 0.1.29

### Patch Changes

- @scalar/themes@0.9.75

## 0.1.28

### Patch Changes

- @scalar/themes@0.9.74

## 0.1.27

### Patch Changes

- @scalar/themes@0.9.73

## 0.1.26

### Patch Changes

- Updated dependencies [89d8b75]
  - @scalar/themes@0.9.72
  - @scalar/use-toasts@0.7.9

## 0.1.25

### Patch Changes

- 0d4520f: fix(themes): improve how we handle zoomed in screens
- Updated dependencies [0d4520f]
  - @scalar/themes@0.9.71

## 0.1.24

### Patch Changes

- @scalar/themes@0.9.70

## 0.1.23

### Patch Changes

- Updated dependencies [c9a8fd8]
- Updated dependencies [9251b22]
- Updated dependencies [8d9a2c0]
  - @scalar/themes@0.9.69
  - @scalar/use-toasts@0.7.9

## 0.1.22

### Patch Changes

- Updated dependencies [e47a698]
  - @scalar/themes@0.9.68
  - @scalar/use-toasts@0.7.9

## 0.1.21

### Patch Changes

- fa6afe8: chore: code formatting
- Updated dependencies [fa6afe8]
  - @scalar/use-toasts@0.7.9
  - @scalar/themes@0.9.67

## 0.1.20

### Patch Changes

- @scalar/themes@0.9.66

## 0.1.19

### Patch Changes

- @scalar/themes@0.9.65

## 0.1.18

### Patch Changes

- @scalar/themes@0.9.64

## 0.1.17

### Patch Changes

- Updated dependencies [51f3177]
  - @scalar/themes@0.9.63

## 0.1.16

### Patch Changes

- Updated dependencies [776a4e2]
- Updated dependencies [2ed681b]
- Updated dependencies [4f12fe4]
  - @scalar/themes@0.9.62

## 0.1.15

### Patch Changes

- @scalar/themes@0.9.61

## 0.1.14

### Patch Changes

- e866487: feat(components): create dark light toggle components
- Updated dependencies [e866487]
  - @scalar/themes@0.9.60

## 0.1.13

### Patch Changes

- Updated dependencies [7b4ab2c]
  - @scalar/themes@0.9.59

## 0.1.12

### Patch Changes

- Updated dependencies [66bc910]
  - @scalar/use-toasts@0.7.8

## 0.1.11

### Patch Changes

- c65f3fc: feat: make it work in SSG environments
- Updated dependencies [6407b2b]
  - @scalar/themes@0.9.58

## 0.1.10

### Patch Changes

- @scalar/themes@0.9.57

## 0.1.9

### Patch Changes

- Updated dependencies [23daedd]
  - @scalar/themes@0.9.56

## 0.1.8

### Patch Changes

- @scalar/themes@0.9.55

## 0.1.7

### Patch Changes

- @scalar/themes@0.9.54

## 0.1.6

### Patch Changes

- @scalar/themes@0.9.53

## 0.1.5

### Patch Changes

- Updated dependencies [1fa0d20]
  - @scalar/themes@0.9.52

## 0.1.4

### Patch Changes

- Updated dependencies [91123e8]
  - @scalar/themes@0.9.51

## 0.1.3

### Patch Changes

- Updated dependencies [1b06f64]
  - @scalar/themes@0.9.50

## 0.1.2

### Patch Changes

- Updated dependencies [d379b81]
- Updated dependencies [f67c3bc]
  - @scalar/themes@0.9.49

## 0.1.1

### Patch Changes

- 0adbfd5: feat(use-hooks): add useBreakpoint hook
- 2a6117e: feat(use-hooks): add computed dark light mode

## 0.1.0

### Minor Changes

- bfad6dc: feat(use-hooks): create @scalar/use-hooks with useColorMode and useClipboard

### Patch Changes

- c3d9f3c: fix(use-hooks): set default color mode to system instead of dark
