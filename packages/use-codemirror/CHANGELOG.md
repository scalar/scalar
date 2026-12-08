# @scalar/use-codemirror

## 0.14.22

### Patch Changes

- [#11278](https://github.com/scalar/scalar/pull/11278): Render read-only API Client responses with ScalarCodeBlock and keep the CodeMirror CSS and HTML modes out of the API Reference bundles.

  Render long responses in a viewport and progressively highlight their source, including long multiline tokens. Use the same language highlighting in short and virtualized code blocks. Apply JSON Preview formatting edits in one pass.

  Use one Tab stop for code folds and move between them with the Up and Down arrow keys. Fold buttons use the shared keyboard focus color.

  Use ScalarCodeBlock with `maxHeight` for bounded API Reference examples and API Client Raw and JSON Preview. Replace imports of ScalarVirtualCodeBlock with ScalarCodeBlock and pass a CSS height limit such as `100vh`.

  Use the same code inset and themed line spacing for short and virtualized API Reference examples.

  Browser Find and native selection are limited to mounted lines in virtualized code blocks. Use Copy for the complete source.

## 0.14.21

### Patch Changes

- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.

## 0.14.20

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.

## 0.14.19

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.14.18

### Patch Changes

- [#10925](https://github.com/scalar/scalar/pull/10925): Stabilize the color-picker edit-position regression test by completing syntax parsing after document changes.

## 0.14.17

### Patch Changes

- [#10824](https://github.com/scalar/scalar/pull/10824): Maintain the CSS color picker locally and declare its Lezer dependency so imports work with strict package-manager layouts.
- [#10734](https://github.com/scalar/scalar/pull/10734): Refresh color swatches when background parsing updates the syntax tree.

## 0.14.16

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.

## 0.14.15

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.14.14

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.14.13

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.14.12

### Patch Changes

- [#9487](https://github.com/scalar/scalar/pull/9487): Render the code fold gutter chevron icons. The marker SVGs had a `viewBox` but no width/height, so they collapsed to zero size and were invisible. Folding worked but had no visual affordance. The chevrons now render at a fixed size, sit centered in the fold gutter, and use a muted color that brightens on hover — in both light and dark mode.

## 0.14.11

### Patch Changes

- [#8647](https://github.com/scalar/scalar/pull/8647): feat: move addressBar path change from debounce to blur

## 0.14.10

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.14.9

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.9**
  - [#8453](https://github.com/scalar/scalar/pull/8453): refactor: remove @ts-expect-error from ScalarTextArea

## 0.14.8

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.8**

## 0.14.7

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.7**

## 0.14.6

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.6**
  - [#8327](https://github.com/scalar/scalar/pull/8327): fix: markdown tables with specified width attributes in td/th break the layout

## 0.14.5

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.5**

## 0.14.4

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.4**

## 0.14.3

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.3**

## 0.14.2

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.2**
  - [#8366](https://github.com/scalar/scalar/pull/8366): fix(components): clean up search components and add snapshots

## 0.14.1

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.1**

## 0.14.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.13.50

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.15**
  - [#8319](https://github.com/scalar/scalar/pull/8319): fix(components): fix adjust sidebar section line height

## 0.13.49

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.14**

## 0.13.48

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.13**

## 0.13.47

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.12**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

## 0.13.46

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.11**
  - [#8276](https://github.com/scalar/scalar/pull/8276): feat(components): standardize form inputs to have a height of 40px

## 0.13.45

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.10**

## 0.13.44

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.9**
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: add optional chevron click handler for the sidebar

## 0.13.43

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.8**

## 0.13.42

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.7**

## 0.13.41

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.6**

## 0.13.40

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.5**

## 0.13.39

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.4**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

## 0.13.38

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.3**
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering

## 0.13.37

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.2**
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right

## 0.13.36

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.1**

## 0.13.35

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.0**
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
  - [#8065](https://github.com/scalar/scalar/pull/8065): feat(components): add editor to ScalarMenu and optionally remove docs

## 0.13.34

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.18.0**
  - [#8077](https://github.com/scalar/scalar/pull/8077): feat: support team workspaces

## 0.13.33

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.17.6**
  - [#8070](https://github.com/scalar/scalar/pull/8070): chore: remove the import modal and change the workspace picker to support groups

## 0.13.32

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.17.5**

## 0.13.31

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.17.4**

## 0.13.30

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.17.3**

## 0.13.29

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.17.2**
  - [#7934](https://github.com/scalar/scalar/pull/7934): fix: z-index issues in addressBar

## 0.13.28

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.17.1**

## 0.13.27

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.17.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

## 0.13.26

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.32**

## 0.13.25

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.31**

## 0.13.24

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.30**

## 0.13.23

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.29**

## 0.13.22

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.28**

## 0.13.21

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.27**

## 0.13.20

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.26**
  - [#7846](https://github.com/scalar/scalar/pull/7846): Fix dev dep issue

## 0.13.19

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.25**

## 0.13.18

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.24**
  - [#7802](https://github.com/scalar/scalar/pull/7802): fix: Vue warning because of deprecated icon syntax

## 0.13.17

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.23**

## 0.13.16

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.22**

## 0.13.15

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.21**

## 0.13.14

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.20**

## 0.13.13

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.19**
  - [#7725](https://github.com/scalar/scalar/pull/7725): fix(components): support slot for nested items icon
  - [#7693](https://github.com/scalar/scalar/pull/7693): feat: markdown default line height

## 0.13.12

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.18**

## 0.13.11

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.17**
  - [#7680](https://github.com/scalar/scalar/pull/7680): feat(components): simplify nested sidebar items styles

## 0.13.10

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.16**

## 0.13.9

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.15**

## 0.13.8

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.14**
  - [#7654](https://github.com/scalar/scalar/pull/7654): fix(components): explicitly set line height for buttons and sections

## 0.13.7

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.13**
  - [#7584](https://github.com/scalar/scalar/pull/7584): fix: remove internal unused export
    - `CARD_Heading_SYMBOL`
    - `FORM_GROUP_SYMBOL`
    - `formatHotKey#isDefault`
    - `LoadingCompletionOptions`
    - `MaybeElement`
    - `ScalarComboBox#isGroup`

  - [#7584](https://github.com/scalar/scalar/pull/7584): fix: remove unused `@scalar/use-toasts` dependency
  - [#7604](https://github.com/scalar/scalar/pull/7604): fix(components): improve sidebar groups
  - [#7589](https://github.com/scalar/scalar/pull/7589): chore(components): upgrade to Storybook 10

## 0.13.6

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.12**
  - [#7562](https://github.com/scalar/scalar/pull/7562): feat(components): remove headless ui from dropdown component

## 0.13.5

### Patch Changes

- [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

#### Updated Dependencies

- **@scalar/components@0.16.11**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

## 0.13.4

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.10**
  - [#7531](https://github.com/scalar/scalar/pull/7531): feat(components): add discrete sidebar group buttons

## 0.13.3

### Patch Changes

- Updated dependencies []:
  - @scalar/components@0.16.9

## 0.13.2

### Patch Changes

- Updated dependencies [[`4ac6227`](https://github.com/scalar/scalar/commit/4ac62278d4205c34a1a302b756ef3632185876cf)]:
  - @scalar/components@0.16.8

## 0.13.1

### Patch Changes

- Updated dependencies []:
  - @scalar/components@0.16.7

## 0.13.0

### Minor Changes

- [#7486](https://github.com/scalar/scalar/pull/7486) [`18a7bcd`](https://github.com/scalar/scalar/commit/18a7bcd8ad00f9f7ee09a562167593c7ed07e01d) Thanks [@marcalexiei](https://github.com/marcalexiei)! - feat: hooks are now only exported from root

  replace `@scalar/use-codemirror/hooks` with `@scalar/use-codemirror`

### Patch Changes

- [#7486](https://github.com/scalar/scalar/pull/7486) [`18a7bcd`](https://github.com/scalar/scalar/commit/18a7bcd8ad00f9f7ee09a562167593c7ed07e01d) Thanks [@marcalexiei](https://github.com/marcalexiei)! - fix: remove unused `codemirror` dependency

- Updated dependencies []:
  - @scalar/components@0.16.6

## 0.12.49

### Patch Changes

- Updated dependencies [[`5aa0380`](https://github.com/scalar/scalar/commit/5aa0380adfcd173e58659fb5dd57df363d985583), [`62b5210`](https://github.com/scalar/scalar/commit/62b521092bafeb8e83e79222e13378c4a19defc8)]:
  - @scalar/components@0.16.5

## 0.12.48

### Patch Changes

- Updated dependencies [[`5a108fc`](https://github.com/scalar/scalar/commit/5a108fcbc52ae7957731c23689896ba353b83d3b), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74)]:
  - @scalar/components@0.16.4

## 0.12.47

### Patch Changes

- Updated dependencies [[`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74)]:
  - @scalar/components@0.16.3

## 0.12.46

### Patch Changes

- Updated dependencies []:
  - @scalar/components@0.16.2

## 0.12.45

### Patch Changes

- [#7226](https://github.com/scalar/scalar/pull/7226) [`bffef40`](https://github.com/scalar/scalar/commit/bffef4092e40d12052f8538267af71bc99b7172f) Thanks [@amritk](https://github.com/amritk)! - feat: added overview page for client v2

- Updated dependencies []:
  - @scalar/components@0.16.1

## 0.12.44

### Patch Changes

- Updated dependencies [[`348f8f6`](https://github.com/scalar/scalar/commit/348f8f6292ef41844fda1fdd3089a55d97adbc0e), [`c22fc4e`](https://github.com/scalar/scalar/commit/c22fc4e5acb49d648014a6100c724a5b33c59cde), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`8a5a6a0`](https://github.com/scalar/scalar/commit/8a5a6a052cc05b0902b05052c80cc429ebc5a730), [`704fa30`](https://github.com/scalar/scalar/commit/704fa302b2cdbb17b19ca2d742537ca163d58c1c), [`a26ced6`](https://github.com/scalar/scalar/commit/a26ced6f2897074f0c102d5ccbff55c6fd520e12), [`6a090a2`](https://github.com/scalar/scalar/commit/6a090a2e07ef961c56041c85ee9786180437593a), [`592533f`](https://github.com/scalar/scalar/commit/592533faf60b6a5ba27909a4ca0847ca9f04a96d), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461), [`c72a2c5`](https://github.com/scalar/scalar/commit/c72a2c59eb80e1f5e216c687229ff90bea88f554), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0)]:
  - @scalar/components@0.16.0

## 0.12.43

### Patch Changes

- Updated dependencies [f8efecd]
  - @scalar/components@0.15.1

## 0.12.42

### Patch Changes

- Updated dependencies [63ff417]
- Updated dependencies [a747da6]
- Updated dependencies [c69cb71]
- Updated dependencies [90d54b6]
  - @scalar/components@0.15.0

## 0.12.41

### Patch Changes

- Updated dependencies [a9f8d56]
  - @scalar/components@0.14.40

## 0.12.40

### Patch Changes

- @scalar/components@0.14.39

## 0.12.39

### Patch Changes

- Updated dependencies [0b3c6fa]
- Updated dependencies [bbceb27]
  - @scalar/components@0.14.38

## 0.12.38

### Patch Changes

- Updated dependencies [db5b649]
  - @scalar/components@0.14.37

## 0.12.37

### Patch Changes

- @scalar/components@0.14.36

## 0.12.36

### Patch Changes

- @scalar/components@0.14.35

## 0.12.35

### Patch Changes

- Updated dependencies [498f771]
- Updated dependencies [8f2a2f2]
  - @scalar/components@0.14.34

## 0.12.34

### Patch Changes

- @scalar/components@0.14.33

## 0.12.33

### Patch Changes

- @scalar/components@0.14.32

## 0.12.32

### Patch Changes

- Updated dependencies [2249fe3]
  - @scalar/components@0.14.31

## 0.12.31

### Patch Changes

- @scalar/components@0.14.30

## 0.12.30

### Patch Changes

- Updated dependencies [c470c60]
  - @scalar/components@0.14.29

## 0.12.29

### Patch Changes

- Updated dependencies [f918582]
- Updated dependencies [422cb2b]
  - @scalar/components@0.14.28

## 0.12.28

### Patch Changes

- @scalar/components@0.14.27

## 0.12.27

### Patch Changes

- @scalar/components@0.14.26

## 0.12.26

### Patch Changes

- Updated dependencies [172e397]
- Updated dependencies [d8b8a5b]
- Updated dependencies [6c24be9]
- Updated dependencies [638120c]
- Updated dependencies [0804cfc]
  - @scalar/components@0.14.25

## 0.12.25

### Patch Changes

- Updated dependencies [58b9321]
- Updated dependencies [fbafeab]
  - @scalar/components@0.14.24

## 0.12.24

### Patch Changes

- @scalar/components@0.14.23

## 0.12.23

### Patch Changes

- Updated dependencies [dd00357]
  - @scalar/components@0.14.22

## 0.12.22

### Patch Changes

- Updated dependencies [f913898]
- Updated dependencies [cf5d6a2]
- Updated dependencies [1af32c0]
- Updated dependencies [f3d0216]
- Updated dependencies [af22451]
  - @scalar/components@0.14.21

## 0.12.21

### Patch Changes

- Updated dependencies [60c7bef]
- Updated dependencies [cac47ea]
  - @scalar/components@0.14.20

## 0.12.20

### Patch Changes

- Updated dependencies [a04cc15]
- Updated dependencies [85ee2ce]
- Updated dependencies [fbaaa12]
- Updated dependencies [85ee2ce]
- Updated dependencies [97721b5]
- Updated dependencies [85ee2ce]
  - @scalar/components@0.14.19

## 0.12.19

### Patch Changes

- Updated dependencies [934dff9]
  - @scalar/components@0.14.18

## 0.12.18

### Patch Changes

- Updated dependencies [cd1c367]
- Updated dependencies [4d89219]
- Updated dependencies [244edda]
- Updated dependencies [1db9130]
  - @scalar/components@0.14.17

## 0.12.17

### Patch Changes

- Updated dependencies [ca77d70]
- Updated dependencies [a696604]
- Updated dependencies [3fdc2f2]
  - @scalar/components@0.14.16

## 0.12.16

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
  - @scalar/components@0.14.15

## 0.12.15

### Patch Changes

- Updated dependencies [533469b]
- Updated dependencies [3393c83]
- Updated dependencies [4f47b3c]
- Updated dependencies [8e85856]
  - @scalar/components@0.14.14

## 0.12.14

### Patch Changes

- Updated dependencies [c907685]
- Updated dependencies [4bbbb32]
  - @scalar/components@0.14.13

## 0.12.13

### Patch Changes

- @scalar/components@0.14.12

## 0.12.12

### Patch Changes

- Updated dependencies [699df60]
  - @scalar/components@0.14.11

## 0.12.11

### Patch Changes

- @scalar/components@0.14.10

## 0.12.10

### Patch Changes

- @scalar/components@0.14.9

## 0.12.9

### Patch Changes

- Updated dependencies [4156f1d]
- Updated dependencies [177438d]
  - @scalar/components@0.14.8

## 0.12.8

### Patch Changes

- @scalar/components@0.14.7

## 0.12.7

### Patch Changes

- Updated dependencies [ba84a3c]
  - @scalar/components@0.14.6

## 0.12.6

### Patch Changes

- Updated dependencies [f1c0c01]
- Updated dependencies [df7efac]
  - @scalar/components@0.14.5

## 0.12.5

### Patch Changes

- @scalar/components@0.14.4

## 0.12.4

### Patch Changes

- Updated dependencies [785939b]
- Updated dependencies [cad6277]
- Updated dependencies [ffa93fa]
- Updated dependencies [cedca9b]
  - @scalar/components@0.14.3

## 0.12.3

### Patch Changes

- @scalar/components@0.14.2

## 0.12.2

### Patch Changes

- ca8d9bc: chore: remove unused dependencies

## 0.12.1

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/components@0.14.1

## 0.12.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- Updated dependencies [5613e40]
- Updated dependencies [483ca93]
- Updated dependencies [0efcab4]
  - @scalar/components@0.14.0

## 0.11.104

### Patch Changes

- Updated dependencies [1843cfe]
  - @scalar/components@0.13.59

## 0.11.103

### Patch Changes

- Updated dependencies [af38fa6]
  - @scalar/components@0.13.58

## 0.11.102

### Patch Changes

- 8c7bad8: chore: move build tooling to esbuild
- Updated dependencies [8c7bad8]
  - @scalar/components@0.13.57

## 0.11.101

### Patch Changes

- @scalar/components@0.13.56

## 0.11.100

### Patch Changes

- Updated dependencies [d2f27f4]
  - @scalar/components@0.13.55

## 0.11.99

### Patch Changes

- @scalar/components@0.13.54

## 0.11.98

### Patch Changes

- @scalar/components@0.13.53

## 0.11.97

### Patch Changes

- Updated dependencies [1f8ac99]
  - @scalar/components@0.13.52

## 0.11.96

### Patch Changes

- Updated dependencies [2b61d8e]
- Updated dependencies [ab4cf5a]
  - @scalar/components@0.13.51

## 0.11.95

### Patch Changes

- Updated dependencies [363276e]
- Updated dependencies [a9f232a]
  - @scalar/components@0.13.50

## 0.11.94

### Patch Changes

- Updated dependencies [cdaafe4]
  - @scalar/components@0.13.49

## 0.11.93

### Patch Changes

- @scalar/components@0.13.48

## 0.11.92

### Patch Changes

- Updated dependencies [5b19c90]
- Updated dependencies [f705230]
  - @scalar/components@0.13.47

## 0.11.91

### Patch Changes

- @scalar/components@0.13.46

## 0.11.90

### Patch Changes

- Updated dependencies [799845f]
- Updated dependencies [73f5553]
  - @scalar/components@0.13.45

## 0.11.89

### Patch Changes

- @scalar/components@0.13.44

## 0.11.88

### Patch Changes

- @scalar/components@0.13.43

## 0.11.87

### Patch Changes

- @scalar/components@0.13.42

## 0.11.86

### Patch Changes

- @scalar/components@0.13.41

## 0.11.85

### Patch Changes

- @scalar/components@0.13.40

## 0.11.84

### Patch Changes

- Updated dependencies [427c325]
- Updated dependencies [9a2d008]
  - @scalar/components@0.13.39

## 0.11.83

### Patch Changes

- Updated dependencies [0f13162]
- Updated dependencies [cc1ec74]
- Updated dependencies [2716898]
  - @scalar/components@0.13.38

## 0.11.82

### Patch Changes

- @scalar/components@0.13.37

## 0.11.81

### Patch Changes

- Updated dependencies [e0ee082]
- Updated dependencies [1437882]
  - @scalar/components@0.13.36

## 0.11.80

### Patch Changes

- @scalar/components@0.13.35

## 0.11.79

### Patch Changes

- @scalar/components@0.13.34

## 0.11.78

### Patch Changes

- Updated dependencies [4d03e0f]
  - @scalar/components@0.13.33

## 0.11.77

### Patch Changes

- Updated dependencies [df4dee8]
- Updated dependencies [8c5b0c6]
  - @scalar/components@0.13.32

## 0.11.76

### Patch Changes

- Updated dependencies [3f99afc]
  - @scalar/components@0.13.31

## 0.11.75

### Patch Changes

- @scalar/components@0.13.30

## 0.11.74

### Patch Changes

- Updated dependencies [479a2ef]
  - @scalar/components@0.13.29

## 0.11.73

### Patch Changes

- Updated dependencies [0d4520f]
  - @scalar/components@0.13.28

## 0.11.72

### Patch Changes

- @scalar/components@0.13.27

## 0.11.71

### Patch Changes

- 7dc4415: feat: adds code mirror history commands
- Updated dependencies [f61e986]
- Updated dependencies [c9a8fd8]
- Updated dependencies [8d9a2c0]
- Updated dependencies [bd70ab6]
- Updated dependencies [e55bfd2]
  - @scalar/components@0.13.26

## 0.11.70

### Patch Changes

- Updated dependencies [e350f23]
- Updated dependencies [e47a698]
  - @scalar/components@0.13.25

## 0.11.69

### Patch Changes

- fa6afe8: chore: code formatting
- Updated dependencies [825bc40]
  - @scalar/components@0.13.24

## 0.11.68

### Patch Changes

- Updated dependencies [69da9e0]
- Updated dependencies [f500435]
  - @scalar/components@0.13.23

## 0.11.67

### Patch Changes

- Updated dependencies [abc40ce]
  - @scalar/components@0.13.22

## 0.11.66

### Patch Changes

- Updated dependencies [9f2ec32]
- Updated dependencies [9f2ec32]
- Updated dependencies [28f23d9]
  - @scalar/components@0.13.21

## 0.11.65

### Patch Changes

- Updated dependencies [0d8b4ea]
  - @scalar/components@0.13.20

## 0.11.64

### Patch Changes

- e241e7d: chore: remove yjs
  - @scalar/components@0.13.19

## 0.11.63

### Patch Changes

- Updated dependencies [42d08d7]
  - @scalar/components@0.13.18

## 0.11.62

### Patch Changes

- Updated dependencies [8b5d905]
- Updated dependencies [8665004]
- Updated dependencies [4f12fe4]
- Updated dependencies [5ab0663]
- Updated dependencies [917214a]
- Updated dependencies [776a4e2]
  - @scalar/components@0.13.17

## 0.11.61

### Patch Changes

- Updated dependencies [aac6c86]
  - @scalar/components@0.13.16

## 0.11.60

### Patch Changes

- Updated dependencies [97d8981]
- Updated dependencies [1bee104]
  - @scalar/components@0.13.15

## 0.11.59

### Patch Changes

- 7f3aa9c: refactor: remove @uiw/codemirror-themes

## 0.11.58

### Patch Changes

- Updated dependencies [2ad0407]
- Updated dependencies [e866487]
  - @scalar/components@0.13.14

## 0.11.57

### Patch Changes

- Updated dependencies [e17ac68]
- Updated dependencies [7b4ab2c]
  - @scalar/components@0.13.13

## 0.11.56

### Patch Changes

- @scalar/components@0.13.12

## 0.11.55

### Patch Changes

- Updated dependencies [794ae62]
  - @scalar/components@0.13.11

## 0.11.54

### Patch Changes

- ec44fe1: refactor: make useCodeMirror testable
- ec44fe1: chore: remove CodeMirror component
- Updated dependencies [46ebb44]
  - @scalar/components@0.13.10

## 0.11.53

### Patch Changes

- Updated dependencies [33c8393]
  - @scalar/components@0.13.9

## 0.11.52

### Patch Changes

- Updated dependencies [c65f3fc]
  - @scalar/components@0.13.8

## 0.11.51

### Patch Changes

- @scalar/components@0.13.7

## 0.11.50

### Patch Changes

- Updated dependencies [23daedd]
  - @scalar/components@0.13.6

## 0.11.49

### Patch Changes

- @scalar/components@0.13.5

## 0.11.48

### Patch Changes

- Updated dependencies [749ebf1]
  - @scalar/components@0.13.4

## 0.11.47

### Patch Changes

- b66a85c: fix: editor view rendering
- Updated dependencies [b66a85c]
  - @scalar/components@0.13.3

## 0.11.46

### Patch Changes

- Updated dependencies [a90d827]
  - @scalar/components@0.13.2

## 0.11.45

### Patch Changes

- d6e7008: fix: requests animation frame to dispatched value
- Updated dependencies [e199e9b]
- Updated dependencies [e199e9b]
- Updated dependencies [e199e9b]
- Updated dependencies [1f730c6]
- Updated dependencies [f30ce11]
  - @scalar/components@0.13.1

## 0.11.44

### Patch Changes

- Updated dependencies [2dd6aa3]
- Updated dependencies [7605d6f]
- Updated dependencies [d08a7ae]
- Updated dependencies [7278742]
- Updated dependencies [3ca88dc]
- Updated dependencies [f6cd5ed]
  - @scalar/components@0.13.0

## 0.11.43

### Patch Changes

- @scalar/components@0.12.76

## 0.11.42

### Patch Changes

- Updated dependencies [6140275]
  - @scalar/components@0.12.75

## 0.11.41

### Patch Changes

- Updated dependencies [324834d]
- Updated dependencies [1b06f64]
  - @scalar/components@0.12.74

## 0.11.40

### Patch Changes

- Updated dependencies [28a6b05]
  - @scalar/components@0.12.73

## 0.11.39

### Patch Changes

- 1e3214c: fix: replace scalarcodeblock with codemirror for response preview
- Updated dependencies [12fed75]
  - @scalar/components@0.12.72

## 0.11.38

### Patch Changes

- Updated dependencies [7abe0f9]
  - @scalar/components@0.12.71

## 0.11.37

### Patch Changes

- Updated dependencies [bfad6dc]
- Updated dependencies [c8fae11]
  - @scalar/components@0.12.70

## 0.11.36

### Patch Changes

- Updated dependencies [0a34402]
  - @scalar/components@0.12.69

## 0.11.35

### Patch Changes

- 0c07766: fix: sets selection style properly"
- Updated dependencies [b5c1982]
- Updated dependencies [7f1bd17]
  - @scalar/components@0.12.68

## 0.11.34

### Patch Changes

- Updated dependencies [b717102]
  - @scalar/components@0.12.67

## 0.11.33

### Patch Changes

- Updated dependencies [be50225]
  - @scalar/components@0.12.66

## 0.11.32

### Patch Changes

- @scalar/components@0.12.65

## 0.11.31

### Patch Changes

- @scalar/components@0.12.64

## 0.11.30

### Patch Changes

- Updated dependencies [cf4e9c4]
- Updated dependencies [bb3dc9d]
  - @scalar/components@0.12.63

## 0.11.29

### Patch Changes

- Updated dependencies [ad12c56]
- Updated dependencies [ada8545]
  - @scalar/components@0.12.62

## 0.11.28

### Patch Changes

- Updated dependencies [197e3ae]
  - @scalar/components@0.12.61

## 0.11.27

### Patch Changes

- @scalar/components@0.12.60

## 0.11.26

### Patch Changes

- Updated dependencies [7700c50]
  - @scalar/components@0.12.59

## 0.11.25

### Patch Changes

- @scalar/components@0.12.58

## 0.11.24

### Patch Changes

- Updated dependencies [32ad241]
  - @scalar/components@0.12.57

## 0.11.23

### Patch Changes

- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [4e50d65]
- Updated dependencies [6bbb815]
  - @scalar/components@0.12.56

## 0.11.22

### Patch Changes

- Updated dependencies [971c04c]
  - @scalar/components@0.12.55

## 0.11.21

### Patch Changes

- 0c34a18: chore: updated vue package to 3.5
- Updated dependencies [0c34a18]
  - @scalar/components@0.12.54

## 0.11.20

### Patch Changes

- Updated dependencies [f935fad]
  - @scalar/components@0.12.53

## 0.11.19

### Patch Changes

- Updated dependencies [0ddd4f3]
  - @scalar/components@0.12.52

## 0.11.18

### Patch Changes

- @scalar/components@0.12.51

## 0.11.17

### Patch Changes

- c9a0d57: fix: sets focused selection color variables

## 0.11.16

### Patch Changes

- Updated dependencies [513e0ad]
- Updated dependencies [5127a37]
  - @scalar/components@0.12.50

## 0.11.15

### Patch Changes

- Updated dependencies [d8baf4e]
  - @scalar/components@0.12.49

## 0.11.14

### Patch Changes

- Updated dependencies [dc20180]
  - @scalar/components@0.12.48

## 0.11.13

### Patch Changes

- Updated dependencies [7beeef3]
  - @scalar/components@0.12.47

## 0.11.12

### Patch Changes

- Updated dependencies [b856652]
  - @scalar/components@0.12.46

## 0.11.11

### Patch Changes

- b8fdc19: feat: foldable code blocks
- b8fdc19: feat: adds useDropdown hook
- Updated dependencies [a08aa37]
- Updated dependencies [ee22a82]
- Updated dependencies [6fd83dc]
  - @scalar/components@0.12.45

## 0.11.10

### Patch Changes

- 4e5de89: fix: lint only if content is given

## 0.11.9

### Patch Changes

- 3a6effa: feat(api-client): add response previews

## 0.11.8

### Patch Changes

- c112f24: fix: remove ScalarCodeBlock that freezes browser in response preview

## 0.11.7

### Patch Changes

- 694c1d8: Add explicit newline

## 0.11.6

### Patch Changes

- 9e3348a: feat: set placeholder usage

## 0.11.5

### Patch Changes

- 6b32eee: feat: add json linter

## 0.11.4

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5

## 0.11.3

### Patch Changes

- b981770: chore: introduce the new @scalar/api-reference-editor

## 0.11.2

### Patch Changes

- a2cb3c3: Migrate away from unintended peer dependencies

## 0.11.1

### Patch Changes

- e0fc110: chore: patch bump all package

## 0.11.0

### Minor Changes

- 7f8ef74: chore: remove aliasing

### Patch Changes

- b38c7ed: Update build configs to a standardized format
- 6fbb57e: feat: release all the packages

## 0.10.5

### Patch Changes

- 7ba851f: feature: client ui updates

## 0.10.4

### Patch Changes

- a13f853: feat: update api client ui

## 0.10.3

### Patch Changes

- 45dc04b: fix: can’t release packages

## 0.10.2

### Patch Changes

- 05e2e27: chore: add provenance statement

## 0.10.1

### Patch Changes

- 96ded16: Externalize y-codemirror

## 0.10.0

### Minor Changes

- 0e64a36: refactor: rename all --theme-_ variables to --scalar-_

### Patch Changes

- 22f2858: chore: ran syncpack to update packages

## 0.9.1

### Patch Changes

- 6889ad9: feat: tab and shift+tab codemirror, and escape codeblock hotkeys

## 0.9.0

### Minor Changes

- 7fb8273: Migrate to @scalar/openapi-parser

## 0.8.10

### Patch Changes

- cecf074: Migrate to oas utils for basic spec operations

## 0.8.9

### Patch Changes

- ef3a015: chore: update to typescript 5.4

## 0.8.8

### Patch Changes

- 5bc2ebf: Add syntax highlighting back to codemirror

## 0.8.7

### Patch Changes

- 5a94530: fix: select all keybinding does not work

## 0.8.6

### Patch Changes

- 1669b27: chore: update dependencies
- 7ea052b: chore: remove some languages from CodeMirror

## 0.8.5

### Patch Changes

- c6b95ca: chore: upgrade from Vite 4 to Vite 5

## 0.8.4

### Patch Changes

- 92a8b9f: chore: update dependencies
- abfb086: chore: remove unused CodeMirror CSS

## 0.8.3

### Patch Changes

- d4fff0de: Externalize yjs depedency in use-codemirror

## 0.8.2

### Patch Changes

- f8650e4f: Bundle codemirror and update packages

## 0.8.1

### Patch Changes

- b1f3cb49: feat: Add optional extensions and reactive provider to useCodemirror

## 0.8.0

### Minor Changes

- 612431b4: Migrate model logic from codemirror component to hook

## 0.7.22

### Patch Changes

- 6da73708: feat: handle application/zip responses in the API client

## 0.7.21

### Patch Changes

- cd7afa70: fix: don't scale codemirror text on mobile webkit

## 0.7.20

### Patch Changes

- 3d712d74: chore: remove light/dark mode features from useCodeMirror

## 0.7.19

### Patch Changes

- 81543f42: chore: add support for Node 18

## 0.7.18

### Patch Changes

- 479a7e3e: fix: bumped @codemirror/state dependency

## 0.7.17

### Patch Changes

- c171c9d9: fix: request body doesn’t reset on navigating to a request without a body

## 0.7.16

### Patch Changes

- a1319e8b: Switched internal component library to use ScalarComponents instead

## 0.7.15

### Patch Changes

- 35dffe4: chore: include @scalar dependencies in the bundle

## 0.7.14

### Patch Changes

- c3b215f: chore: no pinned peer dependency versions

## 0.7.13

### Patch Changes

- 55246e5: chore: rewrite all package.jsons (including their prod, dev and peer dependency requirements)

## 0.7.12

### Patch Changes

- f4681d5: feat: add yaml syntax highlighting

## 0.7.11

### Patch Changes

- 509db1e: refactor: move all api reference refs and watchers to hooks
- a4f1b08: fix: switching documents with collaborative editing mode enabled

## 0.7.10

### Patch Changes

- 64f8a018: fix: make inputs consistent
- 7c3091c6: fix: externalize all deps

## 0.7.9

### Patch Changes

- aa24dbe6: fix: api client reset CSS

## 0.7.8

### Patch Changes

- af4ec8d3: update discord links

## 0.7.7

### Patch Changes

- 1cbcabd7: lots of amazing fixes from when we missed last patch

## 0.7.6

### Patch Changes

- be239745: fix: select all not working in api docs swagger editor

## 0.7.5

### Patch Changes

- b76f4d1e: Reference search + some app hover states

## 0.7.4

### Patch Changes

- 4985562c: polish codemirror theme colors

## 0.7.3

### Patch Changes

- 58af0623: fix missing index ts

## 0.7.2

### Patch Changes

- 8823d7a1: cleanup ui

## 0.7.1

### Patch Changes

- 048555c6: feat: add CHANGELOG.md to the package

## 0.7.0

### Minor Changes

- 3b1fec80: feat: show response body preview for json and html, add html syntax highlighting, no preview for unknown content

### Patch Changes

- b184bdf2: codemirror themeing and other theme fixes
- addd9fa2: feat: use `default` prefix for all CSS variables

## 0.6.0

### Minor Changes

- 87fda5af: chore: update dependencies

### Patch Changes

- ef080a26: chore: format package.json

## 0.5.4

### Patch Changes

- 81336114: add yjs support

## 0.5.3

### Patch Changes

- 068669b6: fix: unwrap extensions list

## 0.5.2

### Patch Changes

- ac492d94: fix: restart CodeMirror when custom extensions are added/removed

## 0.5.1

### Patch Changes

- d51aebe5: chore: remove source files from packages

## 0.5.0

### Minor Changes

- 0902d82c: \* refactor: add the CodeMirror component to @scalar/use-codemirror, use it everywhere
  - feat: allow to pass forceDarkMode to the CodeMirror component

### Patch Changes

- 10498d9d: chore: add README
- 494083a0: add more information to the package.json

## 0.4.0

### Minor Changes

- 5057e213: make npm packages public :-)

## 0.3.1

### Patch Changes

- 6420305b: fix: only require nunjucks where it’s needed

## 0.3.0

### Minor Changes

- b0f5221: manually releasing all packages to make sure the lastest version is on npm

## 0.2.0

### Minor Changes

- a ton of fixes, new fastify plugin

## 0.1.4

### Patch Changes

- fix: externalize dependencies

## 0.1.3

### Patch Changes

- fix: add CSS file to swagger editor

## 0.1.2

### Patch Changes

- 7cd41bc: fix: point main entry to dist folder

## 0.1.1

### Patch Changes

- f46e320: Initial release 👀
