# @scalar/icons

## 0.7.13

### Patch Changes

- [#11470](https://github.com/scalar/scalar/pull/11470): Reduce npm install size by omitting JavaScript and declaration source maps from the icon package. Install Phosphor's raw SVG assets, Chalk, and Node.js types only when developing the icon package.

## 0.7.12

### Patch Changes

- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.

## 0.7.11

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.

## 0.7.10

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.7.9

### Patch Changes

- [#11011](https://github.com/scalar/scalar/pull/11011): Make Vite configuration imports compatible with the native config loader.

## 0.7.8

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.

## 0.7.7

### Patch Changes

- [#10614](https://github.com/scalar/scalar/pull/10614): Clean up lint warnings while preserving runtime behavior, and document intentional schema and type syntax.

## 0.7.6

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.7.5

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.7.4

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.7.3

### Patch Changes

- [#9310](https://github.com/scalar/scalar/pull/9310): The library icon resolver (`@scalar/icons/library`) now eagerly bundles the `interface-content-folder` SVG and pre-populates the icon cache with it. This is the default fallback used by `<SidebarItem>` whenever an item doesn't specify a custom `x-scalar-icon`, so the most common path through the sidebar no longer waits on a per-icon dynamic chunk to resolve. The other 83 SVGs in the library remain lazy.

## 0.7.2

### Patch Changes

- [#8715](https://github.com/scalar/scalar/pull/8715): fix: correct main field in package.json to point to .js instead of non-existent .cjs files

## 0.7.1

### Patch Changes

- [#8624](https://github.com/scalar/scalar/pull/8624): fix: use shallowref to prevent vue warning

## 0.7.0

### Minor Changes

- [#8559](https://github.com/scalar/scalar/pull/8559): feat(icons): improve icon generation with direct re-exports and lazy-load library icons with caching

## 0.6.4

### Patch Changes

- [#8563](https://github.com/scalar/scalar/pull/8563): fix: type declarations don't use the full path for imports

## 0.6.3

### Patch Changes

- [#8529](https://github.com/scalar/scalar/pull/8529): rewrite declaration aliases in built type files

## 0.6.2

### Patch Changes

- [#8508](https://github.com/scalar/scalar/pull/8508): fix: add sideEffects: false to enable tree-shaking for Webpack consumers

## 0.6.1

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.6.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.5.3

### Patch Changes

- [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right

## 0.5.2

### Patch Changes

- [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

## 0.5.1

### Patch Changes

- [#7542](https://github.com/scalar/scalar/pull/7542): fix: move `generate-icons` script outside of src folder

No need to include it in published packages

- [#7542](https://github.com/scalar/scalar/pull/7542): fix: use named instead of star exports

## 0.5.0

### Minor Changes

- [#7199](https://github.com/scalar/scalar/pull/7199) [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0) Thanks [@marcalexiei](https://github.com/marcalexiei)! - feat: update vue to 3.5.21

## 0.4.7

### Patch Changes

- b1ceaab: fix: order of package.json exports for icons

## 0.4.6

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’

## 0.4.5

### Patch Changes

- 4f47b3c: feat(components): scalar icon button cleanup

## 0.4.4

### Patch Changes

- 699df60: feat(components): sidebar search input / button

## 0.4.3

### Patch Changes

- 4156f1d: Expand workspace store integration
- 177438d: feat(components): deprecate ScalarIcon component

## 0.4.2

### Patch Changes

- cad6277: feat(themes)!: migrate to tailwind v4

## 0.4.1

### Patch Changes

- @scalar/use-hooks@0.2.1

## 0.4.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- Updated dependencies [483ca93]
  - @scalar/use-hooks@0.2.0

## 0.3.7

### Patch Changes

- @scalar/use-hooks@0.1.50

## 0.3.6

### Patch Changes

- @scalar/use-hooks@0.1.49

## 0.3.5

### Patch Changes

- Updated dependencies [8c7bad8]
  - @scalar/use-hooks@0.1.48

## 0.3.4

### Patch Changes

- @scalar/use-hooks@0.1.47

## 0.3.3

### Patch Changes

- @scalar/use-hooks@0.1.46

## 0.3.2

### Patch Changes

- @scalar/use-hooks@0.1.45

## 0.3.1

### Patch Changes

- @scalar/use-hooks@0.1.44

## 0.3.0

### Minor Changes

- 49f1297: feat(icons): generate phosphor icons

### Patch Changes

- 2b61d8e: docs(icons): update docs and storybook
- Updated dependencies [2b61d8e]
  - @scalar/use-hooks@0.1.43

## 0.2.0

### Minor Changes

- 363276e: feat(icons): add Phosphor icons to @scalar/icons

### Patch Changes

- Updated dependencies [363276e]
  - @scalar/use-hooks@0.1.42

## 0.1.3

### Patch Changes

- fa6afe8: chore: code formatting

## 0.1.2

### Patch Changes

- 841283d: feat: add list of icons to the README
- ecdb3bc: stye: updates library icons

## 0.1.1

### Patch Changes

- 0c34a18: chore: updated vue package to 3.5

## 0.1.0

### Minor Changes

- dc20180: feat: init
