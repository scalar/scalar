# @scalar/use-toasts

## 0.11.3

No changes in this release.

## 0.11.2

No changes in this release.

## 0.11.1

No changes in this release.

## 0.11.0

### Minor Changes

- [#11392](https://github.com/scalar/scalar/pull/11392): Toasts are styled inside a shadow root. `ScalarToasts` now adds its styles to the root it renders into when it mounts, instead of the package adding them to the document head on import. If you render vue-sonner's `Toaster` yourself, import `vue-sonner/style.css`.

## 0.10.12

### Patch Changes

- [#11281](https://github.com/scalar/scalar/pull/11281): Show a toast fired right before its modal closes. A toast followed by closing a modal that unmounts on close (`toast(); modal.hide()`) moved the toaster into the dialog as it left the page, so the toast never appeared.

## 0.10.11

### Patch Changes

- [#11223](https://github.com/scalar/scalar/pull/11223): Show toasts where the user can see them when a native modal dialog is open. The toaster moves into the topmost open modal, so its toasts paint above it, stay interactive and are announced to screen readers, and moves back once the modal closes. Toasts now go to the most recently mounted toaster that is visible, rather than one left mounted inside a closed modal.

## 0.10.10

### Patch Changes

- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.

## 0.10.9

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.

## 0.10.8

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Support TypeScript 6 builds and compiler API consumers while preserving runtime output and public handler types. Keep Nuxt build tooling on its supported TypeScript 5 compiler.
- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.10.7

### Patch Changes

- [#11011](https://github.com/scalar/scalar/pull/11011): Make Vite configuration imports compatible with the native config loader.

## 0.10.6

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Fix the combobox filter declaration importing a private source alias and restore toast styles after upgrading vue-sonner.
- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.

## 0.10.5

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.10.4

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.10.3

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.10.2

### Patch Changes

- [#8925](https://github.com/scalar/scalar/pull/8925): chore: source vite-plugin-css-injected-by-js from the shared pnpm catalog

## 0.10.1

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.10.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.9.1

### Patch Changes

- [#7473](https://github.com/scalar/scalar/pull/7473) [`ea13cd2`](https://github.com/scalar/scalar/commit/ea13cd2a44ff1ba7f19abcfcad1e51c9e7a0b75d) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: remove `nanoid` unused dependency

- [#7473](https://github.com/scalar/scalar/pull/7473) [`ea13cd2`](https://github.com/scalar/scalar/commit/ea13cd2a44ff1ba7f19abcfcad1e51c9e7a0b75d) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: use named exports instead of star

## 0.9.0

### Minor Changes

- [#7199](https://github.com/scalar/scalar/pull/7199) [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0) Thanks [@marcalexiei](https://github.com/marcalexiei)! - feat: update vue to 3.5.21

## 0.8.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

## 0.7.10

### Patch Changes

- 8c7bad8: chore: move build tooling to esbuild

## 0.7.9

### Patch Changes

- fa6afe8: chore: code formatting

## 0.7.8

### Patch Changes

- 66bc910: chore: update build process

## 0.7.7

### Patch Changes

- 0c34a18: chore: updated vue package to 3.5

## 0.7.6

### Patch Changes

- ad89ca3: fix: autprefixer warnings

## 0.7.5

### Patch Changes

- db92a85: fix(use-toasts): set parent class for scalar toasts

## 0.7.4

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5

## 0.7.3

### Patch Changes

- b981770: chore: introduce the new @scalar/api-reference-editor

## 0.7.2

### Patch Changes

- a2cb3c3: Migrate away from unintended peer dependencies

## 0.7.1

### Patch Changes

- e0fc110: chore: patch bump all package

## 0.7.0

### Minor Changes

- 7f8ef74: chore: remove aliasing

### Patch Changes

- b38c7ed: Update build configs to a standardized format
- 6fbb57e: feat: release all the packages

## 0.6.7

### Patch Changes

- cc5402c: feat: support for descriptions

## 0.6.6

### Patch Changes

- 670156e: chore: bump packages

## 0.6.5

### Patch Changes

- 2e7b074: feat: clean up toast styles and colors

## 0.6.4

### Patch Changes

- 45dc04b: fix: can’t release packages

## 0.6.3

### Patch Changes

- 05e2e27: chore: add provenance statement

## 0.6.2

### Patch Changes

- b234d1d: feat: added two events to standalone references build with tests

## 0.6.1

### Patch Changes

- a8c3045: build: re-introduce @scalar/use-toasts package

## 0.5.15

### Patch Changes

- c6b95ca: chore: upgrade from Vite 4 to Vite 5

## 0.5.14

### Patch Changes

- 92a8b9f: chore: update dependencies

## 0.5.13

### Patch Changes

- 81543f42: chore: add support for Node 18

## 0.5.12

### Patch Changes

- 5ca138ee: - Removed activeBreadCrumb from api-client as its available in the slot
  - Centralized navigation logic
  - use proper anchor navigation instead of scrollIntoView, it will also be saved to history
  - scrolling down will open the next section

## 0.5.11

### Patch Changes

- d1caa4ee: fix: self contain app and toast containers + size changing fix

## 0.5.10

### Patch Changes

- f9bfa97: feat: add buttons to header for classic layout

## 0.5.9

### Patch Changes

- 35dffe4: chore: include @scalar dependencies in the bundle

## 0.5.8

### Patch Changes

- c3b215f: chore: no pinned peer dependency versions

## 0.5.7

### Patch Changes

- 55246e5: chore: rewrite all package.jsons (including their prod, dev and peer dependency requirements)

## 0.5.6

### Patch Changes

- 2eba4010: Refactor and simplify API references layout

## 0.5.5

### Patch Changes

- af4ec8d3: update discord links

## 0.5.4

### Patch Changes

- 1cbcabd7: lots of amazing fixes from when we missed last patch

## 0.5.3

### Patch Changes

- cd5f2685: codemirror colors + font fixes throughout app

## 0.5.2

### Patch Changes

- 048555c6: feat: add CHANGELOG.md to the package

## 0.5.1

### Patch Changes

- addd9fa2: feat: use `default` prefix for all CSS variables

## 0.5.0

### Minor Changes

- 87fda5af: chore: update dependencies

### Patch Changes

- ef080a26: chore: format package.json

## 0.4.1

### Patch Changes

- 10498d9d: chore: add README
- 494083a0: add more information to the package.json

## 0.4.0

### Minor Changes

- 5057e213: make npm packages public :-)

## 0.3.0

### Minor Changes

- b0f5221: manually releasing all packages to make sure the lastest version is on npm
