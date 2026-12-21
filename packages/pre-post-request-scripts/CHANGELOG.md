# @scalar/scripts

## 0.4.82

No changes in this release.

## 0.4.81

No changes in this release.

## 0.4.80

No changes in this release.

## 0.4.79

No changes in this release.

## 0.4.78

No changes in this release.

## 0.4.77

No changes in this release.

## 0.4.76

No changes in this release.

## 0.4.75

### Patch Changes

- [#11363](https://github.com/scalar/scalar/pull/11363): Fix pre-request and post-response scripts in the hosted API Client by loading the sandbox at its canonical URL. Show sandbox startup failures in script results, including in the Collection Runner.

## 0.4.74

No changes in this release.

## 0.4.73

No changes in this release.

## 0.4.72

No changes in this release.

## 0.4.71

### Patch Changes

- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.

## 0.4.70

No changes in this release.

## 0.4.69

No changes in this release.

## 0.4.68

No changes in this release.

## 0.4.67

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.
- [#11099](https://github.com/scalar/scalar/pull/11099): Validate Postman dynamic variables against patched Faker, align Django Ninja test dependencies with its runtime, and compare large desktop request bodies without expensive deep assertions.

  The Postman Faker override and compatibility patch apply only inside this workspace. Published packages keep `postman-collection` external, so separately installed npm consumers still receive its Faker 5 dependency. Prebuilt vendor code is also unaffected. Workspace development uses Node.js 24, which supports loading Faker 10 ES modules from Postman’s CommonJS code.

## 0.4.66

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.4.65

### Patch Changes

- [#11011](https://github.com/scalar/scalar/pull/11011): Make Vite configuration imports compatible with the native config loader.

## 0.4.64

No changes in this release.

## 0.4.63

## 0.4.62

### Patch Changes

- [#10862](https://github.com/scalar/scalar/pull/10862): Show post-response scripts, the agent and request history the response headers the API sent, instead of the values the Scalar proxy sets to protect its origin.

## 0.4.61

## 0.4.60

## 0.4.59

## 0.4.58

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.

## 0.4.57

## 0.4.56

## 0.4.55

### Patch Changes

- [#10559](https://github.com/scalar/scalar/pull/10559): Clean up Biome warnings in package code and tests. Handle rejected debounced callbacks and await streaming writes.

## 0.4.54

## 0.4.53

## 0.4.52

## 0.4.51

## 0.4.50

## 0.4.49

## 0.4.48

## 0.4.47

## 0.4.46

## 0.4.45

## 0.4.44

## 0.4.43

### Patch Changes

- [#10160](https://github.com/scalar/scalar/pull/10160): Pass request duration to post-response scripts as `pm.response.responseTime` in milliseconds and enable the response-time example.
- [#10102](https://github.com/scalar/scalar/pull/10102): Allow response hooks to return a replacement Response before the client processes its body, status, and headers. Add the onResponseReceived configuration callback for API References. Existing hooks can still read responses and return nothing.
- [#10140](https://github.com/scalar/scalar/pull/10140): Replace redundant type assertions with compiler-checked annotations, typed accumulators, and existing guards across helpers, API conversion, request handling, and schema rendering.

  Narrow DOM elements and caught errors before accessing their properties. Correct header lookup to include missing values and handle them during PowerShell snippet generation.

  Validate release-note provider responses, represent unresolved references and absent groups in helper return types, and require narrowing merged object values. Preserve AsyncAPI broker credentials separately from HTTP authentication schemes.

## 0.4.42

## 0.4.41

## 0.4.40

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.4.39

## 0.4.38

## 0.4.37

## 0.4.36

## 0.4.35

## 0.4.34

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.4.33

## 0.4.32

## 0.4.31

## 0.4.30

## 0.4.29

## 0.4.28

## 0.4.27

## 0.4.26

## 0.4.25

## 0.4.24

## 0.4.23

## 0.4.22

## 0.4.21

## 0.4.20

## 0.4.19

### Patch Changes

- [#9338](https://github.com/scalar/scalar/pull/9338): perf: warm up the request scripts sandbox on mount when scripts are present, so the first request no longer pays the sandbox cold-start cost

## 0.4.18

### Patch Changes

- [#9332](https://github.com/scalar/scalar/pull/9332): fix: running scripts on electron

## 0.4.17

## 0.4.16

### Patch Changes

- [#9291](https://github.com/scalar/scalar/pull/9291): chore: import from `@scalar/components` subpaths instead of the package barrel for better tree-shaking
- [#9260](https://github.com/scalar/scalar/pull/9260): chore: remove `'unsafe-eval'` from the desktop/web app CSP

  Pre-request and post-response scripts run through `postman-sandbox`, which relies on `eval`. Instead of allowing `'unsafe-eval'` in the main application CSP, script execution now happens inside an isolated sandbox iframe (`sandbox.html`) that is loaded from a real same-origin URL and carries its own permissive CSP. The host talks to it over `postMessage`, so the main `script-src` no longer needs `'unsafe-eval'`.

## 0.4.15

## 0.4.14

### Patch Changes

- [#9211](https://github.com/scalar/scalar/pull/9211): feat: optimize layout for mobile
  - Hide the document breadcrumb on small screens and surface workspace
    switching from the menu instead, so the top bar stays uncluttered.
  - Convert the document save / discard / pull / push / publish buttons to
    header-button styling and only render the trailing divider when there
    are actual cluster buttons next to it.
  - Stack the address bar onto two rows on small screens so the URL and
    the action cluster (copy / history / send) each get a full row.
  - Hide the "Log in" affordance from the small-screen top bar (the menu
    still owns it) and keep only the primary "Register" CTA there.
  - Give the pre-request and post-response script editors proper vertical
    padding so the help text no longer clips when it wraps.

## 0.4.13

### Patch Changes

- [#9135](https://github.com/scalar/scalar/pull/9135): feat: optimize layout for mobile
  - Hide the document breadcrumb on small screens and surface workspace
    switching from the menu instead, so the top bar stays uncluttered.
  - Convert the document save / discard / pull / push / publish buttons to
    header-button styling and only render the trailing divider when there
    are actual cluster buttons next to it.
  - Stack the address bar onto two rows on small screens so the URL and
    the action cluster (copy / history / send) each get a full row.
  - Hide the "Log in" affordance from the small-screen top bar (the menu
    still owns it) and keep only the primary "Register" CTA there.
  - Give the pre-request and post-response script editors proper vertical
    padding so the help text no longer clips when it wraps.

## 0.4.12

## 0.4.11

## 0.4.10

## 0.4.9

## 0.4.8

## 0.4.7

## 0.4.6

## 0.4.5

## 0.4.4

## 0.4.3

## 0.4.2

## 0.4.1

## 0.4.0

### Minor Changes

- [#8695](https://github.com/scalar/scalar/pull/8695): feat: support post request scripts

## 0.3.18

## 0.3.17

## 0.3.16

## 0.3.15

## 0.3.14

## 0.3.13

### Patch Changes

- [#8563](https://github.com/scalar/scalar/pull/8563): fix: type declarations don't use the full path for imports

## 0.3.12

### Patch Changes

- [#8529](https://github.com/scalar/scalar/pull/8529): rewrite declaration aliases in built type files

## 0.3.11

## 0.3.10

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.3.9

### Patch Changes

- [#8463](https://github.com/scalar/scalar/pull/8463): chore: allow publishing package to registry

#### Updated Dependencies

- **@scalar/components@0.20.9**
  - [#8453](https://github.com/scalar/scalar/pull/8453): refactor: remove @ts-expect-error from ScalarTextArea

- **@scalar/oas-utils@0.10.8**

## 0.3.8

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.7**

- **@scalar/components@0.20.8**

## 0.3.7

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.6**

- **@scalar/components@0.20.7**

## 0.3.6

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.6**
  - [#8327](https://github.com/scalar/scalar/pull/8327): fix: markdown tables with specified width attributes in td/th break the layout

- **@scalar/oas-utils@0.10.5**

## 0.3.5

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.4**

- **@scalar/components@0.20.5**

## 0.3.4

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.3**
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties

- **@scalar/components@0.20.4**

## 0.3.3

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.2**

- **@scalar/components@0.20.3**

## 0.3.2

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.2**
  - [#8366](https://github.com/scalar/scalar/pull/8366): fix(components): clean up search components and add snapshots

- **@scalar/oas-utils@0.10.1**

## 0.3.1

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.10.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

- **@scalar/components@0.20.1**

## 0.3.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.20.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/oas-utils@0.9.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.2.9

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.15**
  - [#8319](https://github.com/scalar/scalar/pull/8319): fix(components): fix adjust sidebar section line height

- **@scalar/oas-utils@0.8.3**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

## 0.2.8

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.14**

- **@scalar/oas-utils@0.8.2**

## 0.2.7

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.8.1**
  - [#8310](https://github.com/scalar/scalar/pull/8310): fix: correctly handle circular documents during the migration to indexdb

- **@scalar/components@0.19.13**

## 0.2.6

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.8.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

- **@scalar/components@0.19.12**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps

## 0.2.5

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.11**
  - [#8276](https://github.com/scalar/scalar/pull/8276): feat(components): standardize form inputs to have a height of 40px

- **@scalar/oas-utils@0.7.0**
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

## 0.2.4

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.48**

- **@scalar/components@0.19.10**

## 0.2.3

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.47**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: remove unnecessary property truncation in example generation
  - [#8248](https://github.com/scalar/scalar/pull/8248): chore: map themeId to slug and add default operation to drafts

- **@scalar/components@0.19.9**
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: add optional chevron click handler for the sidebar

## 0.2.2

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.46**

- **@scalar/components@0.19.8**

## 0.2.1

### Patch Changes

- [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

#### Updated Dependencies

- **@scalar/oas-utils@0.6.45**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

- **@scalar/components@0.19.7**

## 0.2.0

### Minor Changes

- [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.44**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

- **@scalar/components@0.19.6**

## 0.1.0

### Minor Changes

- [#8126](https://github.com/scalar/scalar/pull/8126): feat: use `postman-sandbox` for the `pm` JS API

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.43**
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb

- **@scalar/components@0.19.5**

## 0.0.89

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.4**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

- **@scalar/oas-utils@0.6.42**

## 0.0.88

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.3**
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering

- **@scalar/oas-utils@0.6.41**

## 0.0.87

### Patch Changes

- [#8121](https://github.com/scalar/scalar/pull/8121): feat: added post response scripts/testing to api client v2

#### Updated Dependencies

- **@scalar/components@0.19.2**
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right

- **@scalar/oas-utils@0.6.40**
  - [#8121](https://github.com/scalar/scalar/pull/8121): chore: moved client plugin types to oas-utils so they can be shared

## 0.0.86

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.39**

- **@scalar/components@0.19.1**

## 0.0.85

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.19.0**
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
  - [#8065](https://github.com/scalar/scalar/pull/8065): feat(components): add editor to ScalarMenu and optionally remove docs

- **@scalar/oas-utils@0.6.38**

## 0.0.84

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.18.0**
  - [#8077](https://github.com/scalar/scalar/pull/8077): feat: support team workspaces

- **@scalar/oas-utils@0.6.37**

## 0.0.83

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.36**
  - [#8037](https://github.com/scalar/scalar/pull/8037): Improve error message when running oas-utils tests while test-servers are not running

- **@scalar/components@0.17.6**
  - [#8070](https://github.com/scalar/scalar/pull/8070): chore: remove the import modal and change the workspace picker to support groups

## 0.0.82

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.35**

- **@scalar/components@0.17.5**

## 0.0.81

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.34**

- **@scalar/components@0.17.4**

## 0.0.80

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.33**

- **@scalar/components@0.17.3**

## 0.0.79

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.17.2**
  - [#7934](https://github.com/scalar/scalar/pull/7934): fix: z-index issues in addressBar

- **@scalar/oas-utils@0.6.32**

## 0.0.78

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.31**

- **@scalar/components@0.17.1**

## 0.0.77

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.17.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

- **@scalar/oas-utils@0.6.30**

## 0.0.76

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.29**

- **@scalar/components@0.16.32**

## 0.0.75

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.28**

- **@scalar/components@0.16.31**

## 0.0.74

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.27**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

- **@scalar/components@0.16.30**

## 0.0.73

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.26**

- **@scalar/components@0.16.29**

## 0.0.72

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.25**

- **@scalar/components@0.16.28**

## 0.0.71

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.24**

- **@scalar/components@0.16.27**

## 0.0.70

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.26**
  - [#7846](https://github.com/scalar/scalar/pull/7846): Fix dev dep issue

- **@scalar/oas-utils@0.6.23**

## 0.0.69

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.22**
  - [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

- **@scalar/components@0.16.25**

## 0.0.68

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.24**
  - [#7802](https://github.com/scalar/scalar/pull/7802): fix: Vue warning because of deprecated icon syntax

- **@scalar/oas-utils@0.6.21**

## 0.0.67

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.20**

- **@scalar/components@0.16.23**

## 0.0.66

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.19**

- **@scalar/components@0.16.22**

## 0.0.65

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.18**

- **@scalar/components@0.16.21**

## 0.0.64

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.17**

- **@scalar/components@0.16.20**

## 0.0.63

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.19**
  - [#7725](https://github.com/scalar/scalar/pull/7725): fix(components): support slot for nested items icon
  - [#7693](https://github.com/scalar/scalar/pull/7693): feat: markdown default line height

- **@scalar/oas-utils@0.6.16**

## 0.0.62

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.15**

- **@scalar/components@0.16.18**

## 0.0.61

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.17**
  - [#7680](https://github.com/scalar/scalar/pull/7680): feat(components): simplify nested sidebar items styles

## 0.0.60

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.14**

- **@scalar/components@0.16.16**

## 0.0.59

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.13**

- **@scalar/components@0.16.15**

## 0.0.58

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.14**
  - [#7654](https://github.com/scalar/scalar/pull/7654): fix(components): explicitly set line height for buttons and sections

- **@scalar/oas-utils@0.6.12**

## 0.0.57

### Patch Changes

- [#7637](https://github.com/scalar/scalar/pull/7637): fix: remove exports exntries pointing to non-existing files
- [#7637](https://github.com/scalar/scalar/pull/7637): fix: output type declaration in the correct folder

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

- **@scalar/oas-utils@0.6.12**

## 0.0.56

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.12**
  - [#7562](https://github.com/scalar/scalar/pull/7562): feat(components): remove headless ui from dropdown component

## 0.0.55

### Patch Changes

- [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

#### Updated Dependencies

- **@scalar/components@0.16.11**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/oas-utils@0.6.11**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

## 0.0.54

### Patch Changes

#### Updated Dependencies

- **@scalar/components@0.16.10**
  - [#7531](https://github.com/scalar/scalar/pull/7531): feat(components): add discrete sidebar group buttons

- **@scalar/oas-utils@0.6.10**

## 0.0.53

### Patch Changes

- Updated dependencies []:
  - @scalar/components@0.16.9
  - @scalar/oas-utils@0.6.9

## 0.0.52

### Patch Changes

- Updated dependencies [[`4ac6227`](https://github.com/scalar/scalar/commit/4ac62278d4205c34a1a302b756ef3632185876cf)]:
  - @scalar/components@0.16.8
  - @scalar/oas-utils@0.6.8

## 0.0.51

### Patch Changes

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a), [`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/oas-utils@0.6.7
  - @scalar/components@0.16.7

## 0.0.50

### Patch Changes

- Updated dependencies []:
  - @scalar/oas-utils@0.6.6
  - @scalar/components@0.16.6

## 0.0.49

### Patch Changes

- Updated dependencies [[`5aa0380`](https://github.com/scalar/scalar/commit/5aa0380adfcd173e58659fb5dd57df363d985583), [`62b5210`](https://github.com/scalar/scalar/commit/62b521092bafeb8e83e79222e13378c4a19defc8)]:
  - @scalar/components@0.16.5
  - @scalar/oas-utils@0.6.5

## 0.0.48

### Patch Changes

- Updated dependencies [[`0519a33`](https://github.com/scalar/scalar/commit/0519a33c7d3f3cf65b93b37392c51d3c0586cbab), [`5a108fc`](https://github.com/scalar/scalar/commit/5a108fcbc52ae7957731c23689896ba353b83d3b), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74)]:
  - @scalar/oas-utils@0.6.4
  - @scalar/components@0.16.4

## 0.0.47

### Patch Changes

- Updated dependencies [[`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74)]:
  - @scalar/components@0.16.3
  - @scalar/oas-utils@0.6.3

## 0.0.46

### Patch Changes

- Updated dependencies [[`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/oas-utils@0.6.2
  - @scalar/components@0.16.2

## 0.0.45

### Patch Changes

- Updated dependencies []:
  - @scalar/oas-utils@0.6.1
  - @scalar/components@0.16.1

## 0.0.44

### Patch Changes

- Updated dependencies [[`348f8f6`](https://github.com/scalar/scalar/commit/348f8f6292ef41844fda1fdd3089a55d97adbc0e), [`c22fc4e`](https://github.com/scalar/scalar/commit/c22fc4e5acb49d648014a6100c724a5b33c59cde), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`9661e81`](https://github.com/scalar/scalar/commit/9661e81907d1a9b74ba30f270f2d6c8e49834cd5), [`81b0a7a`](https://github.com/scalar/scalar/commit/81b0a7a4245619f03161eae639dc5834b77432b6), [`8a5a6a0`](https://github.com/scalar/scalar/commit/8a5a6a052cc05b0902b05052c80cc429ebc5a730), [`704fa30`](https://github.com/scalar/scalar/commit/704fa302b2cdbb17b19ca2d742537ca163d58c1c), [`0319b8a`](https://github.com/scalar/scalar/commit/0319b8a8652a50667776b2e9fd27c3e15b34f765), [`a26ced6`](https://github.com/scalar/scalar/commit/a26ced6f2897074f0c102d5ccbff55c6fd520e12), [`6a090a2`](https://github.com/scalar/scalar/commit/6a090a2e07ef961c56041c85ee9786180437593a), [`592533f`](https://github.com/scalar/scalar/commit/592533faf60b6a5ba27909a4ca0847ca9f04a96d), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461), [`c72a2c5`](https://github.com/scalar/scalar/commit/c72a2c59eb80e1f5e216c687229ff90bea88f554), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0)]:
  - @scalar/components@0.16.0
  - @scalar/oas-utils@0.6.0

## 0.0.43

### Patch Changes

- Updated dependencies [f8efecd]
- Updated dependencies [f8efecd]
  - @scalar/components@0.15.1
  - @scalar/oas-utils@0.5.2

## 0.0.42

### Patch Changes

- 1e01464: Adds a new ApiReferenceConfigWithSource type and make the base ApiReferenceConfig type agnostic of any document sources.
- Updated dependencies [debdcf6]
- Updated dependencies [63ff417]
- Updated dependencies [a747da6]
- Updated dependencies [c69cb71]
- Updated dependencies [90d54b6]
  - @scalar/oas-utils@0.5.1
  - @scalar/components@0.15.0

## 0.0.41

### Patch Changes

- Updated dependencies [008a0f3]
- Updated dependencies [f833196]
- Updated dependencies [a9f8d56]
  - @scalar/oas-utils@0.5.0
  - @scalar/components@0.14.40

## 0.0.40

### Patch Changes

- @scalar/oas-utils@0.4.34
- @scalar/components@0.14.39

## 0.0.39

### Patch Changes

- Updated dependencies [0b3c6fa]
- Updated dependencies [bbceb27]
  - @scalar/components@0.14.38
  - @scalar/oas-utils@0.4.33

## 0.0.38

### Patch Changes

- Updated dependencies [db5b649]
  - @scalar/components@0.14.37
  - @scalar/oas-utils@0.4.32

## 0.0.37

### Patch Changes

- @scalar/oas-utils@0.4.31
- @scalar/components@0.14.36

## 0.0.36

### Patch Changes

- @scalar/oas-utils@0.4.30
- @scalar/components@0.14.35

## 0.0.35

### Patch Changes

- Updated dependencies [498f771]
- Updated dependencies [8f2a2f2]
  - @scalar/components@0.14.34
  - @scalar/oas-utils@0.4.29

## 0.0.34

### Patch Changes

- @scalar/oas-utils@0.4.28
- @scalar/components@0.14.33

## 0.0.33

### Patch Changes

- @scalar/oas-utils@0.4.27
- @scalar/components@0.14.32

## 0.0.32

### Patch Changes

- Updated dependencies [821717b]
- Updated dependencies [2249fe3]
  - @scalar/oas-utils@0.4.26
  - @scalar/components@0.14.31

## 0.0.31

### Patch Changes

- @scalar/oas-utils@0.4.25
- @scalar/components@0.14.30

## 0.0.30

### Patch Changes

- Updated dependencies [c470c60]
  - @scalar/components@0.14.29
  - @scalar/oas-utils@0.4.24

## 0.0.29

### Patch Changes

- Updated dependencies [714b197]
- Updated dependencies [98c55d0]
- Updated dependencies [f918582]
- Updated dependencies [cededd8]
- Updated dependencies [a6ae22a]
- Updated dependencies [422cb2b]
- Updated dependencies [976366f]
  - @scalar/oas-utils@0.4.23
  - @scalar/components@0.14.28

## 0.0.28

### Patch Changes

- @scalar/oas-utils@0.4.22
- @scalar/components@0.14.27

## 0.0.27

### Patch Changes

- Updated dependencies [e2272a1]
- Updated dependencies [b6f4b60]
  - @scalar/oas-utils@0.4.21
  - @scalar/components@0.14.26

## 0.0.26

### Patch Changes

- Updated dependencies [bbef120]
- Updated dependencies [a1429ca]
- Updated dependencies [172e397]
- Updated dependencies [66b18fc]
- Updated dependencies [5f022b5]
- Updated dependencies [d8b8a5b]
- Updated dependencies [6c24be9]
- Updated dependencies [638120c]
- Updated dependencies [0804cfc]
  - @scalar/oas-utils@0.4.20
  - @scalar/components@0.14.25

## 0.0.25

### Patch Changes

- a93afcc: docs(pre-post-request-scripts): fix discord badge link
- Updated dependencies [3de82ac]
- Updated dependencies [58b9321]
- Updated dependencies [fbafeab]
  - @scalar/oas-utils@0.4.19
  - @scalar/components@0.14.24

## 0.0.24

### Patch Changes

- Updated dependencies [46bfd2f]
  - @scalar/oas-utils@0.4.18
  - @scalar/components@0.14.23

## 0.0.23

### Patch Changes

- Updated dependencies [46ebe6e]
- Updated dependencies [dd00357]
  - @scalar/oas-utils@0.4.17
  - @scalar/components@0.14.22

## 0.0.22

### Patch Changes

- Updated dependencies [f913898]
- Updated dependencies [cf5d6a2]
- Updated dependencies [94d6d0c]
- Updated dependencies [1af32c0]
- Updated dependencies [b957a2c]
- Updated dependencies [f3d0216]
- Updated dependencies [af22451]
  - @scalar/components@0.14.21
  - @scalar/oas-utils@0.4.16

## 0.0.21

### Patch Changes

- Updated dependencies [60c7bef]
- Updated dependencies [cac47ea]
  - @scalar/components@0.14.20
  - @scalar/oas-utils@0.4.15

## 0.0.20

### Patch Changes

- Updated dependencies [a04cc15]
- Updated dependencies [85ee2ce]
- Updated dependencies [fbaaa12]
- Updated dependencies [85ee2ce]
- Updated dependencies [97721b5]
- Updated dependencies [85ee2ce]
  - @scalar/components@0.14.19
  - @scalar/oas-utils@0.4.14

## 0.0.19

### Patch Changes

- Updated dependencies [934dff9]
- Updated dependencies [71958fd]
  - @scalar/components@0.14.18
  - @scalar/oas-utils@0.4.13

## 0.0.18

### Patch Changes

- Updated dependencies [c826b3e]
- Updated dependencies [cd1c367]
- Updated dependencies [80acf84]
- Updated dependencies [4d89219]
- Updated dependencies [244edda]
- Updated dependencies [1db9130]
  - @scalar/oas-utils@0.4.12
  - @scalar/components@0.14.17

## 0.0.17

### Patch Changes

- 3fdc2f2: feat(api-reference): unify inconsistent font styles across scalar client and ref, and improve consistency"
- Updated dependencies [58287f8]
- Updated dependencies [74fdc0e]
- Updated dependencies [ca77d70]
- Updated dependencies [a696604]
- Updated dependencies [3fdc2f2]
  - @scalar/oas-utils@0.4.11
  - @scalar/components@0.14.16

## 0.0.16

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/oas-utils@0.4.10
  - @scalar/components@0.14.15

## 0.0.15

### Patch Changes

- Updated dependencies [533469b]
- Updated dependencies [3393c83]
- Updated dependencies [4f47b3c]
- Updated dependencies [23b150b]
- Updated dependencies [8e85856]
  - @scalar/components@0.14.14
  - @scalar/oas-utils@0.4.9

## 0.0.14

### Patch Changes

- Updated dependencies [c907685]
- Updated dependencies [4bbbb32]
  - @scalar/components@0.14.13
  - @scalar/oas-utils@0.4.8

## 0.0.13

### Patch Changes

- @scalar/components@0.14.12
- @scalar/oas-utils@0.4.7

## 0.0.12

### Patch Changes

- Updated dependencies [699df60]
  - @scalar/components@0.14.11

## 0.0.11

### Patch Changes

- Updated dependencies [979139e]
- Updated dependencies [aaf90bf]
  - @scalar/oas-utils@0.4.6
  - @scalar/components@0.14.10

## 0.0.10

### Patch Changes

- @scalar/components@0.14.9

## 0.0.9

### Patch Changes

- Updated dependencies [2974dd6]
- Updated dependencies [221e35f]
- Updated dependencies [4156f1d]
- Updated dependencies [177438d]
  - @scalar/oas-utils@0.4.5
  - @scalar/components@0.14.8

## 0.0.8

### Patch Changes

- @scalar/oas-utils@0.4.4
- @scalar/components@0.14.7

## 0.0.7

### Patch Changes

- Updated dependencies [8165b3b]
- Updated dependencies [ba84a3c]
  - @scalar/oas-utils@0.4.3
  - @scalar/components@0.14.6

## 0.0.6

### Patch Changes

- Updated dependencies [f1c0c01]
- Updated dependencies [df7efac]
- Updated dependencies [7ca47ab]
  - @scalar/components@0.14.5
  - @scalar/oas-utils@0.4.2

## 0.0.5

### Patch Changes

- @scalar/components@0.14.4
- @scalar/oas-utils@0.4.1

## 0.0.4

### Patch Changes

- cad6277: feat(themes)!: migrate to tailwind v4
- Updated dependencies [785939b]
- Updated dependencies [1e87feb]
- Updated dependencies [cad6277]
- Updated dependencies [ffa93fa]
- Updated dependencies [cedca9b]
  - @scalar/components@0.14.3
  - @scalar/oas-utils@0.4.0

## 0.0.3

### Patch Changes

- Updated dependencies [151ef09]
- Updated dependencies [442c0a3]
  - @scalar/oas-utils@0.3.2
  - @scalar/components@0.14.2

## 0.0.2

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/components@0.14.1
  - @scalar/oas-utils@0.3.1

## 0.0.1

### Patch Changes

- Updated dependencies [30bab1d]
- Updated dependencies [5613e40]
- Updated dependencies [483ca93]
- Updated dependencies [0efcab4]
  - @scalar/oas-utils@0.3.0
  - @scalar/components@0.14.0
