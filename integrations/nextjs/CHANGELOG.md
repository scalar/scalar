# @scalar/nextjs-api-reference

## 0.12.32

No changes in this release.

## 0.12.31

No changes in this release.

## 0.12.30

No changes in this release.

## 0.12.29

No changes in this release.

## 0.12.28

### Patch Changes

- [#11352](https://github.com/scalar/scalar/pull/11352): Plugins can add named themes to the list of available themes with a new `themes` slot. Select one with `theme: '<slug>'`; it renders on top of the default theme in the same layer as the built-in themes, so `customCss` still overrides it, and the developer tools theme picker lists it first. Built-in theme names are reserved, and an unknown `theme` now renders the default theme with a warning instead of being rewritten to `'default'` when the configuration is parsed. `ScalarThemeSwatches` takes an optional `baseCss` for the colors a partial theme leaves out.

  Nuxt's bundled palette uses the same theme registry, so a theme selected in `ScalarApiReference` can supply its own colors.

  Docusaurus uses its bundled palette by default. A selected plugin theme follows the site's light and dark setting. In Hono, Next.js, SvelteKit, FastAPI, Django Ninja, and NestJS, plugin themes selected in the developer tools also apply to cards and sidebars.

## 0.12.27

No changes in this release.

## 0.12.26

No changes in this release.

## 0.12.25

No changes in this release.

## 0.12.24

No changes in this release.

## 0.12.23

No changes in this release.

## 0.12.22

No changes in this release.

## 0.12.21

No changes in this release.

## 0.12.20

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Support TypeScript 6 builds and compiler API consumers while preserving runtime output and public handler types. Keep Nuxt build tooling on its supported TypeScript 5 compiler.

## 0.12.19

### Patch Changes

- [#11011](https://github.com/scalar/scalar/pull/11011): Make Vite configuration imports compatible with the native config loader.

## 0.12.18

No changes in this release.

## 0.12.17

## 0.12.16

## 0.12.15

## 0.12.14

## 0.12.13

## 0.12.12

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update declaration tooling while preserving bundled integration types.

## 0.12.11

## 0.12.10

## 0.12.9

## 0.12.8

## 0.12.7

## 0.12.6

## 0.12.5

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

## 0.12.4

## 0.12.3

## 0.12.2

## 0.12.1

## 0.12.0

### Minor Changes

- [#10100](https://github.com/scalar/scalar/pull/10100): Support request-specific async configuration and custom response headers. Export configuration and handler option types.

### Patch Changes

- [#10105](https://github.com/scalar/scalar/pull/10105): Add production browser compatibility coverage for Next.js 15 and 16.

## 0.11.18

## 0.11.17

## 0.11.16

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.11.15

## 0.11.14

## 0.11.13

## 0.11.12

## 0.11.11

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.11.10

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.11.9

## 0.11.8

## 0.11.7

## 0.11.6

## 0.11.5

## 0.11.4

## 0.11.3

## 0.11.2

## 0.11.1

## 0.11.0

### Minor Changes

- [#9422](https://github.com/scalar/scalar/pull/9422): Add a `nonce` option for Content Security Policy support.

  When you pass a `nonce`, the rendered HTML stamps it onto the inline `<script>` and the CDN `<script>` tag (and Scalar's own `<style>` tags, plus a matching `<meta property="csp-nonce">`). This lets the API Reference run under a strict `script-src` with no `unsafe-inline` and no `unsafe-eval`.

  ```ts
  ApiReference({
    url: '/openapi.json',
    // Match this value in your `script-src` CSP directive.
    nonce: 'r4nd0m',
  })
  ```

  Note: `style-src` still needs `'unsafe-inline'`. The reference renders inline `style="…"` attributes, which a CSP nonce can never authorize (nonces only apply to `<script>`, `<style>` and `<link>` elements), so a nonce-only `style-src` is not possible. The win is a fully strict `script-src`.

## 0.10.20

## 0.10.19

## 0.10.18

## 0.10.17

## 0.10.16

## 0.10.15

## 0.10.14

## 0.10.13

## 0.10.12

## 0.10.11

## 0.10.10

## 0.10.9

### Patch Changes

- [#8873](https://github.com/scalar/scalar/pull/8873): refactor: migrate integrations to client-side rendering package

## 0.10.8

## 0.10.7

## 0.10.6

## 0.10.5

## 0.10.4

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.10.3

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.3**

## 0.10.2

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.2**

## 0.10.1

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.1**

## 0.10.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.9.26

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.45**

## 0.9.25

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.44**

## 0.9.24

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.43**

## 0.9.23

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.42**

## 0.9.22

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.41**

## 0.9.21

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.40**

## 0.9.20

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.39**

## 0.9.19

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.38**

## 0.9.18

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.37**

## 0.9.17

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.36**

## 0.9.16

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.35**

## 0.9.15

### Patch Changes

- [#7908](https://github.com/scalar/scalar/pull/7908): fix: use named instead of star exports

## 0.9.14

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.34**

## 0.9.13

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.33**

## 0.9.12

### Patch Changes

- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

## 0.9.11

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.32**

## 0.9.10

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.31**

## 0.9.9

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.30**

## 0.9.8

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.29**

## 0.9.7

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.28**

## 0.9.6

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.27

## 0.9.5

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.26

## 0.9.4

### Patch Changes

- Updated dependencies [[`daa5df4`](https://github.com/scalar/scalar/commit/daa5df45386fa2305275fbf0a7bbcede6bcf9edc)]:
  - @scalar/core@0.3.25

## 0.9.3

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.24

## 0.9.2

### Patch Changes

- [#7375](https://github.com/scalar/scalar/pull/7375) [`55bb334`](https://github.com/scalar/scalar/commit/55bb3346d1f9ac964770acc90aa810266a972d96) Thanks [@stefanprobst](https://github.com/stefanprobst)! - relax peerDependency range for nextjs to support v16

- Updated dependencies []:
  - @scalar/core@0.3.23

## 0.9.1

### Patch Changes

- Updated dependencies [[`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/core@0.3.22

## 0.9.0

### Minor Changes

- [#7105](https://github.com/scalar/scalar/pull/7105) [`c713362`](https://github.com/scalar/scalar/commit/c7133623da7ac5f2cfe501ad55fffb89978f21f1) Thanks [@marcalexiei](https://github.com/marcalexiei)! - feat(next-js): make `ApiReference` return a synchronous route handler

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.21

## 0.8.23

### Patch Changes

- @scalar/core@0.3.20

## 0.8.22

### Patch Changes

- Updated dependencies [1e01464]
  - @scalar/core@0.3.19

## 0.8.21

### Patch Changes

- @scalar/core@0.3.18

## 0.8.20

### Patch Changes

- Updated dependencies [fd2c4ba]
  - @scalar/core@0.3.17

## 0.8.19

### Patch Changes

- @scalar/core@0.3.16

## 0.8.18

### Patch Changes

- @scalar/core@0.3.15

## 0.8.17

### Patch Changes

- @scalar/core@0.3.14

## 0.8.16

### Patch Changes

- Updated dependencies [5f022b5]
  - @scalar/core@0.3.13

## 0.8.15

### Patch Changes

- Updated dependencies [7dfbe9e]
  - @scalar/core@0.3.12

## 0.8.14

### Patch Changes

- @scalar/core@0.3.11

## 0.8.13

### Patch Changes

- @scalar/core@0.3.10

## 0.8.12

### Patch Changes

- @scalar/core@0.3.9

## 0.8.11

### Patch Changes

- @scalar/core@0.3.8

## 0.8.10

### Patch Changes

- Updated dependencies [66347d4]
  - @scalar/core@0.3.7

## 0.8.9

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/core@0.3.6

## 0.8.8

### Patch Changes

- @scalar/core@0.3.5

## 0.8.7

### Patch Changes

- @scalar/core@0.3.4

## 0.8.6

### Patch Changes

- 161733e: docs: new README

## 0.8.5

### Patch Changes

- 6ead9cd: chore: remove unused dependencies
- 4156f1d: Expand workspace store integration
  - @scalar/core@0.3.3

## 0.8.4

### Patch Changes

- @scalar/core@0.3.2
- @scalar/types@0.2.2

## 0.8.3

### Patch Changes

- e660779: chore: bump version

## 0.8.1

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/types@0.2.1
  - @scalar/core@0.3.1

## 0.8.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- Updated dependencies [483ca93]
  - @scalar/types@0.2.0
  - @scalar/core@0.3.0

## 0.7.17

### Patch Changes

- Updated dependencies [be8a6ec]
  - @scalar/types@0.1.16
  - @scalar/core@0.2.16

## 0.7.16

### Patch Changes

- Updated dependencies [f711ab5]
- Updated dependencies [0222ad4]
- Updated dependencies [cb9428c]
- Updated dependencies [67aa0f4]
  - @scalar/types@0.1.15
  - @scalar/core@0.2.15

## 0.7.15

### Patch Changes

- Updated dependencies [8c7bad8]
  - @scalar/types@0.1.14
  - @scalar/core@0.2.14

## 0.7.14

### Patch Changes

- e8457cb: Unify themes across scalar. Cleanup interface and remove CJS build.
- Updated dependencies [e8457cb]
  - @scalar/types@0.1.13
  - @scalar/core@0.2.13

## 0.7.13

### Patch Changes

- Updated dependencies [62c4ce3]
  - @scalar/types@0.1.12
  - @scalar/core@0.2.12

## 0.7.12

### Patch Changes

- Updated dependencies [eb4854d]
  - @scalar/types@0.1.11
  - @scalar/core@0.2.11

## 0.7.11

### Patch Changes

- @scalar/types@0.1.10
- @scalar/core@0.2.10

## 0.7.10

### Patch Changes

- Updated dependencies [17e7d02]
  - @scalar/types@0.1.9
  - @scalar/core@0.2.9

## 0.7.9

### Patch Changes

- Updated dependencies [feaa314]
  - @scalar/types@0.1.8
  - @scalar/core@0.2.8

## 0.7.8

### Patch Changes

- Updated dependencies [9def02e]
- Updated dependencies [3745d77]
  - @scalar/types@0.1.7
  - @scalar/core@0.2.7

## 0.7.7

### Patch Changes

- Updated dependencies [3783345]
  - @scalar/types@0.1.6
  - @scalar/core@0.2.6

## 0.7.6

### Patch Changes

- Updated dependencies [e09dab3]
- Updated dependencies [04e27a1]
  - @scalar/types@0.1.5
  - @scalar/core@0.2.5

## 0.7.5

### Patch Changes

- Updated dependencies [8efedf3]
- Updated dependencies [82a4ba8]
- Updated dependencies [57feba6]
  - @scalar/types@0.1.4
  - @scalar/core@0.2.4

## 0.7.4

### Patch Changes

- Updated dependencies [543a16c]
- Updated dependencies [57e96a0]
  - @scalar/types@0.1.3
  - @scalar/core@0.2.3

## 0.7.3

### Patch Changes

- Updated dependencies [7a8965c]
- Updated dependencies [49dffff]
  - @scalar/types@0.1.2
  - @scalar/core@0.2.2

## 0.7.2

### Patch Changes

- Updated dependencies [39c0f47]
  - @scalar/types@0.1.1
  - @scalar/core@0.2.1

## 0.7.1

### Patch Changes

- Updated dependencies [01f2610]
  - @scalar/core@0.2.0

## 0.7.0

### Minor Changes

- 5f9a8a2: feat!: remove the spec prefix, make content and url top-level attributes

### Patch Changes

- Updated dependencies [5f9a8a2]
  - @scalar/types@0.1.0
  - @scalar/core@0.1.3

## 0.6.1

### Patch Changes

- Updated dependencies [fc6a45e]
  - @scalar/types@0.0.41
  - @scalar/core@0.1.2

## 0.6.0

### Minor Changes

- dd38a68: feat: use html rendering lib from @scalar/core

### Patch Changes

- Updated dependencies [4d03e0f]
  - @scalar/types@0.0.40
  - @scalar/core@0.1.1

## 0.5.15

### Patch Changes

- Updated dependencies [bab7990]
- Updated dependencies [2c621d4]
  - @scalar/types@0.0.39

## 0.5.14

### Patch Changes

- Updated dependencies [7f1a40e]
  - @scalar/types@0.0.38

## 0.5.13

### Patch Changes

- Updated dependencies [89d8b75]
- Updated dependencies [8a04b8d]
  - @scalar/types@0.0.37

## 0.5.12

### Patch Changes

- Updated dependencies [4db5161]
  - @scalar/types@0.0.36

## 0.5.11

### Patch Changes

- c10bbf5: chore: code style
- Updated dependencies [946a5df]
- Updated dependencies [cf14cbb]
  - @scalar/types@0.0.35

## 0.5.10

### Patch Changes

- @scalar/types@0.0.34

## 0.5.9

### Patch Changes

- fa6afe8: chore: code formatting
- Updated dependencies [54fdfcb]
- Updated dependencies [fa6afe8]
  - @scalar/types@0.0.33

## 0.5.8

### Patch Changes

- Updated dependencies [f500435]
- Updated dependencies [b5727ef]
- Updated dependencies [34e6f52]
- Updated dependencies [f2b082a]
  - @scalar/types@0.0.32

## 0.5.7

### Patch Changes

- Updated dependencies [a30e7cc]
  - @scalar/types@0.0.31

## 0.5.6

### Patch Changes

- @scalar/types@0.0.30

## 0.5.5

### Patch Changes

- Updated dependencies [be34e7d]
  - @scalar/types@0.0.29

## 0.5.4

### Patch Changes

- Updated dependencies [702c386]
- Updated dependencies [f1f39b0]
  - @scalar/types@0.0.28

## 0.5.3

### Patch Changes

- 0261b6f: chore: move to new integrations/ folder

## 0.5.2

### Patch Changes

- Updated dependencies [b552db5]
  - @scalar/types@0.0.27

## 0.5.1

### Patch Changes

- Updated dependencies [60cd6f1]
- Updated dependencies [60cd6f1]
  - @scalar/types@0.0.26

## 0.5.0

### Minor Changes

- 63350ce: chore: react 19 upgrade minor bump

### Patch Changes

- 90529fc: chore: upgrade to react 19

## 0.4.108

### Patch Changes

- 776dac0: chore: bump next.js peerDependencies fr fr

## 0.4.107

### Patch Changes

- 4bb4d67: chore: bump nextjs peerDependencies

## 0.4.106

### Patch Changes

- Updated dependencies [c263aaf]
  - @scalar/types@0.0.25

## 0.4.105

### Patch Changes

- Updated dependencies [fbef0c3]
  - @scalar/types@0.0.24

## 0.4.104

### Patch Changes

- Updated dependencies [c2f5f08]
  - @scalar/types@0.0.23

## 0.4.103

### Patch Changes

- Updated dependencies [baaad1c]
- Updated dependencies [c984ac8]
  - @scalar/types@0.0.22

## 0.4.102

### Patch Changes

- Updated dependencies [9d23f95]
  - @scalar/types@0.0.21

## 0.4.101

### Patch Changes

- Updated dependencies [f67c3bc]
  - @scalar/types@0.0.20

## 0.4.100

### Patch Changes

- a40999d: chore: added type safety rule noUncheckedIndexedAccess
  - @scalar/types@0.0.19

## 0.4.99

### Patch Changes

- @scalar/types@0.0.19

## 0.4.98

### Patch Changes

- Updated dependencies [fb798c8]
  - @scalar/types@0.0.18

## 0.4.97

### Patch Changes

- @scalar/types@0.0.17

## 0.4.96

### Patch Changes

- dbbe38f: feat: add framework identifier for debugging purposes
- Updated dependencies [dbbe38f]
  - @scalar/types@0.0.16

## 0.4.95

### Patch Changes

- @scalar/types@0.0.15

## 0.4.94

### Patch Changes

- Updated dependencies [e911047]
  - @scalar/types@0.0.14

## 0.4.93

### Patch Changes

- 95351fe: feat: pin cdn version in integrations

## 0.4.92

### Patch Changes

- Updated dependencies [9dc2ab7]
  - @scalar/types@0.0.13

## 0.4.91

### Patch Changes

- Updated dependencies [8f12149]
  - @scalar/types@0.0.12

## 0.4.90

### Patch Changes

- Updated dependencies [f961940]
  - @scalar/types@0.0.11

## 0.4.89

### Patch Changes

- @scalar/types@0.0.10

## 0.4.88

### Patch Changes

- 86a4c9c: chore: fix import of ReferenceConfiguration

## 0.4.87

### Patch Changes

- @scalar/types@0.0.9

## 0.4.86

### Patch Changes

- Updated dependencies [dc9aff2]
  - @scalar/types@0.0.8

## 0.4.85

### Patch Changes

- Updated dependencies [a07cfc8]
- Updated dependencies [023ca15]
- Updated dependencies [85872b6]
  - @scalar/types@0.0.7

## 0.4.84

### Patch Changes

- 44e7e75: feat(nextjs-openapi): added next.js openapi generation integration
  - @scalar/types@0.0.6

## 0.4.83

### Patch Changes

- Updated dependencies [f8f8787]
  - @scalar/api-reference@1.25.7

## 0.4.82

### Patch Changes

- Updated dependencies [5138b03]
  - @scalar/api-reference@1.25.6

## 0.4.81

### Patch Changes

- @scalar/api-reference@1.25.5

## 0.4.80

### Patch Changes

- Updated dependencies [abb8ddd]
  - @scalar/api-reference@1.25.4

## 0.4.79

### Patch Changes

- @scalar/api-reference@1.25.3

## 0.4.78

### Patch Changes

- @scalar/api-reference@1.25.2

## 0.4.77

### Patch Changes

- @scalar/api-reference@1.25.1

## 0.4.76

### Patch Changes

- Updated dependencies [78db8f5]
  - @scalar/api-reference@1.25.0

## 0.4.75

### Patch Changes

- @scalar/api-reference@1.24.77

## 0.4.74

### Patch Changes

- Updated dependencies [48693d7]
- Updated dependencies [a9f3005]
  - @scalar/api-reference@1.24.76

## 0.4.73

### Patch Changes

- Updated dependencies [c220358]
- Updated dependencies [ee0c360]
  - @scalar/api-reference@1.24.75

## 0.4.72

### Patch Changes

- Updated dependencies [476f3e7]
- Updated dependencies [c450bb3]
- Updated dependencies [8411bb1]
  - @scalar/api-reference@1.24.74

## 0.4.71

### Patch Changes

- Updated dependencies [58e5912]
  - @scalar/api-reference@1.24.73

## 0.4.70

### Patch Changes

- Updated dependencies [55a3265]
  - @scalar/api-reference@1.24.72

## 0.4.69

### Patch Changes

- Updated dependencies [2f6180a]
- Updated dependencies [17e06de]
  - @scalar/api-reference@1.24.71

## 0.4.68

### Patch Changes

- Updated dependencies [9df93c1]
  - @scalar/api-reference@1.24.70

## 0.4.67

### Patch Changes

- Updated dependencies [9cc6311]
  - @scalar/api-reference@1.24.69

## 0.4.66

### Patch Changes

- @scalar/api-reference@1.24.68

## 0.4.65

### Patch Changes

- @scalar/api-reference@1.24.67

## 0.4.64

### Patch Changes

- @scalar/api-reference@1.24.66

## 0.4.63

### Patch Changes

- @scalar/api-reference@1.24.65

## 0.4.62

### Patch Changes

- @scalar/api-reference@1.24.64

## 0.4.61

### Patch Changes

- @scalar/api-reference@1.24.63

## 0.4.60

### Patch Changes

- @scalar/api-reference@1.24.62

## 0.4.59

### Patch Changes

- @scalar/api-reference@1.24.61

## 0.4.58

### Patch Changes

- @scalar/api-reference@1.24.60

## 0.4.57

### Patch Changes

- @scalar/api-reference@1.24.59

## 0.4.56

### Patch Changes

- Updated dependencies [81b330e]
- Updated dependencies [201b661]
- Updated dependencies [0bea5b6]
  - @scalar/api-reference@1.24.58

## 0.4.55

### Patch Changes

- @scalar/api-reference@1.24.57

## 0.4.54

### Patch Changes

- Updated dependencies [240a618]
  - @scalar/api-reference@1.24.56

## 0.4.53

### Patch Changes

- Updated dependencies [05c1360]
  - @scalar/api-reference@1.24.55

## 0.4.52

### Patch Changes

- @scalar/api-reference@1.24.54

## 0.4.51

### Patch Changes

- @scalar/api-reference@1.24.53

## 0.4.50

### Patch Changes

- Updated dependencies [5ebcee3]
  - @scalar/api-reference@1.24.52

## 0.4.49

### Patch Changes

- Updated dependencies [401446c]
  - @scalar/api-reference@1.24.51

## 0.4.48

### Patch Changes

- 2a335dd: chore: exclude react from the build to avoid version conflicts
  - @scalar/api-reference@1.24.50

## 0.4.47

### Patch Changes

- 8e593ae: chore: make react and next a peer dependency
- Updated dependencies [d894fb7]
- Updated dependencies [cf92fab]
  - @scalar/api-reference@1.24.49

## 0.4.46

### Patch Changes

- Updated dependencies [7076725]
  - @scalar/api-reference@1.24.48

## 0.4.45

### Patch Changes

- Updated dependencies [c144aea]
- Updated dependencies [5271732]
- Updated dependencies [af5b342]
  - @scalar/api-reference@1.24.47

## 0.4.44

### Patch Changes

- @scalar/api-reference@1.24.46

## 0.4.43

### Patch Changes

- @scalar/api-reference@1.24.45

## 0.4.42

### Patch Changes

- @scalar/api-reference@1.24.44

## 0.4.41

### Patch Changes

- Updated dependencies [3f579d8]
  - @scalar/api-reference@1.24.43

## 0.4.40

### Patch Changes

- Updated dependencies [274af41]
  - @scalar/api-reference@1.24.42

## 0.4.39

### Patch Changes

- @scalar/api-reference@1.24.41

## 0.4.38

### Patch Changes

- Updated dependencies [e285a6b]
- Updated dependencies [4023d52]
- Updated dependencies [2f10a39]
- Updated dependencies [c2ac68a]
- Updated dependencies [fc096b6]
- Updated dependencies [1961751]
  - @scalar/api-reference@1.24.40

## 0.4.37

### Patch Changes

- Updated dependencies [0ac627d]
- Updated dependencies [9840fdd]
  - @scalar/api-reference@1.24.39

## 0.4.36

### Patch Changes

- @scalar/api-reference@1.24.38

## 0.4.35

### Patch Changes

- Updated dependencies [e649da6]
  - @scalar/api-reference@1.24.37

## 0.4.34

### Patch Changes

- @scalar/api-reference@1.24.36

## 0.4.33

### Patch Changes

- Updated dependencies [0a33194]
  - @scalar/api-reference@1.24.35

## 0.4.32

### Patch Changes

- @scalar/api-reference@1.24.34

## 0.4.31

### Patch Changes

- @scalar/api-reference@1.24.33

## 0.4.30

### Patch Changes

- @scalar/api-reference@1.24.32

## 0.4.29

### Patch Changes

- Updated dependencies [7662097]
- Updated dependencies [f8982ed]
  - @scalar/api-reference@1.24.31

## 0.4.28

### Patch Changes

- Updated dependencies [b4d6d4a]
  - @scalar/api-reference@1.24.30

## 0.4.27

### Patch Changes

- Updated dependencies [ebf1ee9]
- Updated dependencies [613def2]
  - @scalar/api-reference@1.24.29

## 0.4.26

### Patch Changes

- @scalar/api-reference@1.24.28

## 0.4.25

### Patch Changes

- @scalar/api-reference@1.24.27

## 0.4.24

### Patch Changes

- @scalar/api-reference@1.24.26

## 0.4.23

### Patch Changes

- Updated dependencies [429e928]
  - @scalar/api-reference@1.24.25

## 0.4.22

### Patch Changes

- Updated dependencies [bbbabe6]
  - @scalar/api-reference@1.24.24

## 0.4.21

### Patch Changes

- Updated dependencies [b87617c]
- Updated dependencies [975e555]
- Updated dependencies [646dab2]
- Updated dependencies [7f4d22e]
- Updated dependencies [a32f137]
  - @scalar/api-reference@1.24.23

## 0.4.20

### Patch Changes

- @scalar/api-reference@1.24.22

## 0.4.19

### Patch Changes

- Updated dependencies [cefe804]
- Updated dependencies [4861362]
- Updated dependencies [cefe804]
- Updated dependencies [4126c40]
  - @scalar/api-reference@1.24.21

## 0.4.18

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5
- Updated dependencies [94e68ab]
  - @scalar/api-reference@1.24.20

## 0.4.17

### Patch Changes

- Updated dependencies [b981770]
- Updated dependencies [89afbcf]
- Updated dependencies [06471ed]
- Updated dependencies [06471ed]
  - @scalar/api-reference@1.24.19

## 0.4.16

### Patch Changes

- @scalar/api-reference@1.24.18

## 0.4.15

### Patch Changes

- @scalar/api-reference@1.24.17

## 0.4.14

### Patch Changes

- Updated dependencies [716811f]
- Updated dependencies [5812c2f]
- Updated dependencies [ee5fdee]
  - @scalar/api-reference@1.24.16

## 0.4.13

### Patch Changes

- Updated dependencies [d7a011a]
- Updated dependencies [40d7c3d]
  - @scalar/api-reference@1.24.15

## 0.4.12

### Patch Changes

- 008ac8c: feat: add URL support
- Updated dependencies [fb9baa5]
  - @scalar/api-reference@1.24.14

## 0.4.11

### Patch Changes

- Updated dependencies [5e92eab]
  - @scalar/api-reference@1.24.13

## 0.4.10

### Patch Changes

- Updated dependencies [bcbcfc5]
  - @scalar/api-reference@1.24.12

## 0.4.9

### Patch Changes

- Updated dependencies [f03b626]
  - @scalar/api-reference@1.24.11

## 0.4.8

### Patch Changes

- Updated dependencies [d982f18]
  - @scalar/api-reference@1.24.10

## 0.4.7

### Patch Changes

- @scalar/api-reference@1.24.9

## 0.4.6

### Patch Changes

- @scalar/api-reference@1.24.8

## 0.4.5

### Patch Changes

- Updated dependencies [43f0d4b]
  - @scalar/api-reference@1.24.7

## 0.4.4

### Patch Changes

- a2cb3c3: Migrate away from unintended peer dependencies
- Updated dependencies [a2cb3c3]
  - @scalar/api-reference@1.24.6

## 0.4.3

### Patch Changes

- Updated dependencies [ee584b9]
  - @scalar/api-reference@1.24.5

## 0.4.2

### Patch Changes

- @scalar/api-reference@1.24.4

## 0.4.1

### Patch Changes

- e0fc110: chore: patch bump all package
- Updated dependencies [e0fc110]
- Updated dependencies [f0acc89]
  - @scalar/api-reference@1.24.3

## 0.4.0

### Minor Changes

- 7f8ef74: chore: remove aliasing

### Patch Changes

- 6fbb57e: feat: release all the packages
- 54e73aa: chore: updpate docs for next.js pages router
- Updated dependencies [7f8ef74]
- Updated dependencies [689677a]
- Updated dependencies [326dcfb]
- Updated dependencies [b4db5da]
- Updated dependencies [d54eb42]
- Updated dependencies [68eede9]
- Updated dependencies [96347a1]
- Updated dependencies [8494349]
- Updated dependencies [b38c7ed]
- Updated dependencies [6fbb57e]
- Updated dependencies [6d11a8a]
  - @scalar/api-reference@1.24.0

## 0.3.62

### Patch Changes

- @scalar/api-reference@1.23.5

## 0.3.61

### Patch Changes

- @scalar/api-reference@1.23.4

## 0.3.60

### Patch Changes

- Updated dependencies [c951512]
  - @scalar/api-reference@1.23.3

## 0.3.59

### Patch Changes

- Updated dependencies [3619881]
  - @scalar/api-reference@1.23.2

## 0.3.58

### Patch Changes

- Updated dependencies [7d21723]
  - @scalar/api-reference@1.23.1

## 0.3.57

### Patch Changes

- Updated dependencies [7d3bc16]
- Updated dependencies [7d3bc16]
  - @scalar/api-reference@1.23.0

## 0.3.56

### Patch Changes

- Updated dependencies [6c870da]
  - @scalar/api-reference@1.22.56

## 0.3.55

### Patch Changes

- @scalar/api-reference@1.22.55

## 0.3.54

### Patch Changes

- Updated dependencies [cc5402c]
- Updated dependencies [b3a46c7]
  - @scalar/api-reference@1.22.54

## 0.3.53

### Patch Changes

- Updated dependencies [5a9c298]
- Updated dependencies [cad7eef]
  - @scalar/api-reference@1.22.53

## 0.3.52

### Patch Changes

- Updated dependencies [4bc33db]
- Updated dependencies [30953fa]
  - @scalar/api-reference@1.22.52

## 0.3.51

### Patch Changes

- Updated dependencies [6ccdd5c]
- Updated dependencies [4d01a2a]
  - @scalar/api-reference@1.22.51

## 0.3.50

### Patch Changes

- @scalar/api-reference@1.22.50

## 0.3.49

### Patch Changes

- @scalar/api-reference@1.22.49

## 0.3.48

### Patch Changes

- Updated dependencies [37471ee]
  - @scalar/api-reference@1.22.48

## 0.3.47

### Patch Changes

- Updated dependencies [4b78b40]
- Updated dependencies [8865d12]
  - @scalar/api-reference@1.22.47

## 0.3.46

### Patch Changes

- Updated dependencies [594ac4e]
  - @scalar/api-reference@1.22.46

## 0.3.45

### Patch Changes

- Updated dependencies [5aa656f]
  - @scalar/api-reference@1.22.45

## 0.3.44

### Patch Changes

- Updated dependencies [496bca4]
- Updated dependencies [f677ff5]
- Updated dependencies [28c8dc5]
  - @scalar/api-reference@1.22.44

## 0.3.43

### Patch Changes

- @scalar/api-reference@1.22.43

## 0.3.42

### Patch Changes

- Updated dependencies [a1cbb21]
  - @scalar/api-reference@1.22.42

## 0.3.41

### Patch Changes

- 1ce9661: feat: intro cards redesign
- Updated dependencies [1ce9661]
  - @scalar/api-reference@1.22.41

## 0.3.40

### Patch Changes

- @scalar/api-reference@1.22.40

## 0.3.39

### Patch Changes

- Updated dependencies [1305f28]
- Updated dependencies [4ba9fed]
- Updated dependencies [bf35da5]
- Updated dependencies [ab5d017]
- Updated dependencies [484bd33]
- Updated dependencies [bf35da5]
  - @scalar/api-reference@1.22.39

## 0.3.38

### Patch Changes

- Updated dependencies [64cc35f]
  - @scalar/api-reference@1.22.38

## 0.3.37

### Patch Changes

- Updated dependencies [e3a72bb]
  - @scalar/api-reference@1.22.37

## 0.3.36

### Patch Changes

- Updated dependencies [79e3caa]
- Updated dependencies [5d0e06c]
- Updated dependencies [c6ee654]
  - @scalar/api-reference@1.22.36

## 0.3.35

### Patch Changes

- @scalar/api-reference@1.22.35

## 0.3.34

### Patch Changes

- Updated dependencies [15625a2]
  - @scalar/api-reference@1.22.34

## 0.3.33

### Patch Changes

- @scalar/api-reference@1.22.33

## 0.3.32

### Patch Changes

- @scalar/api-reference@1.22.32

## 0.3.31

### Patch Changes

- Updated dependencies [3748dc5]
  - @scalar/api-reference@1.22.31

## 0.3.30

### Patch Changes

- Updated dependencies [36819a2]
  - @scalar/api-reference@1.22.30

## 0.3.29

### Patch Changes

- @scalar/api-reference@1.22.29

## 0.3.28

### Patch Changes

- Updated dependencies [192f348]
  - @scalar/api-reference@1.22.28

## 0.3.27

### Patch Changes

- Updated dependencies [ce44360]
- Updated dependencies [7622134]
  - @scalar/api-reference@1.22.27

## 0.3.26

### Patch Changes

- Updated dependencies [26d9146]
  - @scalar/api-reference@1.22.26

## 0.3.25

### Patch Changes

- Updated dependencies [5b24896]
- Updated dependencies [64024a5]
- Updated dependencies [36e1e66]
- Updated dependencies [2e7b074]
- Updated dependencies [298735f]
  - @scalar/api-reference@1.22.25

## 0.3.24

### Patch Changes

- 45dc04b: fix: can’t release packages
- Updated dependencies [9ba838b]
- Updated dependencies [45dc04b]
  - @scalar/api-reference@1.22.24

## 0.3.23

### Patch Changes

- 05e2e27: chore: add provenance statement
- Updated dependencies [05e2e27]
  - @scalar/api-reference@1.22.23

## 0.3.22

### Patch Changes

- Updated dependencies [f1bf5bc]
- Updated dependencies [085a0c2]
  - @scalar/api-reference@1.22.22

## 0.3.21

### Patch Changes

- Updated dependencies [07211ad]
- Updated dependencies [801ad65]
- Updated dependencies [d4fa19b]
- Updated dependencies [b234d1d]
  - @scalar/api-reference@1.22.21

## 0.3.20

### Patch Changes

- 9201802: chore: update example page title
- Updated dependencies [a8c3045]
- Updated dependencies [1324378]
- Updated dependencies [9201802]
  - @scalar/api-reference@1.22.20

## 0.3.19

### Patch Changes

- @scalar/api-reference@1.22.19

## 0.3.18

### Patch Changes

- Updated dependencies [45dccb0]
- Updated dependencies [abff1f4]
  - @scalar/api-reference@1.22.18

## 0.3.17

### Patch Changes

- Updated dependencies [b42479c]
- Updated dependencies [4c38ac1]
  - @scalar/api-reference@1.22.17

## 0.3.16

### Patch Changes

- Updated dependencies [7e1d318]
  - @scalar/api-reference@1.22.16

## 0.3.15

### Patch Changes

- Updated dependencies [fc2c90f]
  - @scalar/api-reference@1.22.15

## 0.3.14

### Patch Changes

- Updated dependencies [b8e3f09]
  - @scalar/api-reference@1.22.14

## 0.3.13

### Patch Changes

- Updated dependencies [c05c90e]
- Updated dependencies [2700c5c]
  - @scalar/api-reference@1.22.13

## 0.3.12

### Patch Changes

- Updated dependencies [55398db]
  - @scalar/api-reference@1.22.12

## 0.3.11

### Patch Changes

- Updated dependencies [b24b455]
- Updated dependencies [43e1217]
  - @scalar/api-reference@1.22.11

## 0.3.10

### Patch Changes

- @scalar/api-reference@1.22.10

## 0.3.9

### Patch Changes

- Updated dependencies [6f68b40]
- Updated dependencies [4d31b19]
  - @scalar/api-reference@1.22.9

## 0.3.8

### Patch Changes

- Updated dependencies [24662c3]
  - @scalar/api-reference@1.22.8

## 0.3.7

### Patch Changes

- Updated dependencies [c408cf5]
  - @scalar/api-reference@1.22.7

## 0.3.6

### Patch Changes

- Updated dependencies [cf12a95]
- Updated dependencies [7b37c63]
  - @scalar/api-reference@1.22.6

## 0.3.5

### Patch Changes

- Updated dependencies [d03ab0f]
  - @scalar/api-reference@1.22.5

## 0.3.4

### Patch Changes

- Updated dependencies [adc0693]
  - @scalar/api-reference@1.22.4

## 0.3.3

### Patch Changes

- 85a0074: fix: hotfix integration fonts
  - @scalar/api-reference@1.22.3

## 0.3.2

### Patch Changes

- @scalar/api-reference@1.22.2

## 0.3.1

### Patch Changes

- Updated dependencies [8dc1640]
  - @scalar/api-reference@1.22.1

## 0.3.0

### Minor Changes

- 0e64a36: refactor: rename all --theme-_ variables to --scalar-_

### Patch Changes

- 22f2858: chore: ran syncpack to update packages
- Updated dependencies [22f2858]
- Updated dependencies [ced76e5]
- Updated dependencies [0e64a36]
- Updated dependencies [3afec45]
  - @scalar/api-reference@1.22.0

## 0.2.41

### Patch Changes

- Updated dependencies [851017a]
  - @scalar/api-reference@1.21.2

## 0.2.40

### Patch Changes

- Updated dependencies [b4abb34]
  - @scalar/api-reference@1.21.1

## 0.2.39

### Patch Changes

- Updated dependencies [51d4997]
  - @scalar/api-reference@1.20.32

## 0.2.38

### Patch Changes

- Updated dependencies [b903a2f]
  - @scalar/api-reference@1.20.31

## 0.2.37

### Patch Changes

- Updated dependencies [deabe4c]
- Updated dependencies [3ba9774]
- Updated dependencies [a14fc32]
- Updated dependencies [3d4d83e]
  - @scalar/api-reference@1.20.30

## 0.2.36

### Patch Changes

- @scalar/api-reference@1.20.29

## 0.2.35

### Patch Changes

- Updated dependencies [622f31b]
- Updated dependencies [f2c2ce8]
  - @scalar/api-reference@1.20.28

## 0.2.34

### Patch Changes

- Updated dependencies [605f522]
  - @scalar/api-reference@1.20.27

## 0.2.33

### Patch Changes

- Updated dependencies [050410a]
  - @scalar/api-reference@1.20.26

## 0.2.32

### Patch Changes

- Updated dependencies [1504d3b]
  - @scalar/api-reference@1.20.25

## 0.2.31

### Patch Changes

- Updated dependencies [ab58747]
  - @scalar/api-reference@1.20.24

## 0.2.30

### Patch Changes

- @scalar/api-reference@1.20.23

## 0.2.29

### Patch Changes

- Updated dependencies [4089634]
  - @scalar/api-reference@1.20.22

## 0.2.28

### Patch Changes

- @scalar/api-reference@1.20.21

## 0.2.27

### Patch Changes

- @scalar/api-reference@1.20.20

## 0.2.26

### Patch Changes

- Updated dependencies [c99f6ff]
  - @scalar/api-reference@1.20.18

## 0.2.25

### Patch Changes

- Updated dependencies [5b4c8a5]
  - @scalar/api-reference@1.20.17

## 0.2.24

### Patch Changes

- Updated dependencies [5232eab]
  - @scalar/api-reference@1.20.16

## 0.2.23

### Patch Changes

- Updated dependencies [8f03345]
  - @scalar/api-reference@1.20.15

## 0.2.22

### Patch Changes

- Updated dependencies [78f2ab3]
  - @scalar/api-reference@1.20.14

## 0.2.21

### Patch Changes

- Updated dependencies [8b0691b]
  - @scalar/api-reference@1.20.13

## 0.2.20

### Patch Changes

- Updated dependencies [999dfc9]
  - @scalar/api-reference@1.20.12

## 0.2.19

### Patch Changes

- d70bda7: fix: text decoration targetting in themes + unused css in themes
- Updated dependencies [d70bda7]
  - @scalar/api-reference@1.20.11

## 0.2.18

### Patch Changes

- ae193a8: feat: sidebar border indents + theme polish
- Updated dependencies [ae193a8]
- Updated dependencies [bec8e52]
  - @scalar/api-reference@1.20.10

## 0.2.17

### Patch Changes

- Updated dependencies [5260d07]
- Updated dependencies [f861efa]
  - @scalar/api-reference@1.20.9

## 0.2.16

### Patch Changes

- @scalar/api-reference@1.20.8

## 0.2.15

### Patch Changes

- Updated dependencies [1e658b0]
- Updated dependencies [06c57ca]
  - @scalar/api-reference@1.20.7

## 0.2.14

### Patch Changes

- @scalar/api-reference@1.20.6

## 0.2.13

### Patch Changes

- Updated dependencies [0c5e22c]
  - @scalar/api-reference@1.20.5

## 0.2.12

### Patch Changes

- @scalar/api-reference@1.20.4

## 0.2.11

### Patch Changes

- Updated dependencies [61a97e2]
  - @scalar/api-reference@1.20.3

## 0.2.10

### Patch Changes

- Updated dependencies [9fe930c]
  - @scalar/api-reference@1.20.2

## 0.2.9

### Patch Changes

- Updated dependencies [4b5a136]
- Updated dependencies [1fb2eac]
- Updated dependencies [01476a9]
- Updated dependencies [083e0a1]
  - @scalar/api-reference@1.20.1

## 0.2.8

### Patch Changes

- Updated dependencies [6dc67c1]
- Updated dependencies [c4500f6]
- Updated dependencies [41f0d86]
- Updated dependencies [31aae5e]
  - @scalar/api-reference@1.20.0

## 0.2.7

### Patch Changes

- Updated dependencies [63deb4f]
  - @scalar/api-reference@1.19.7

## 0.2.6

### Patch Changes

- Updated dependencies [e2491c1]
  - @scalar/api-reference@1.19.6

## 0.2.5

### Patch Changes

- 00abdc5: chore: remove body margin reset everywhere, it’s not needed anymore
- e520363: feat: added oauth2 implicit login flow
- Updated dependencies [00abdc5]
- Updated dependencies [e520363]
  - @scalar/api-reference@1.19.5

## 0.2.4

### Patch Changes

- Updated dependencies [c987a90]
  - @scalar/api-reference@1.19.4

## 0.2.3

### Patch Changes

- Updated dependencies [fc3f821]
- Updated dependencies [21195b7]
- Updated dependencies [68cda2b]
  - @scalar/api-reference@1.19.3

## 0.2.2

### Patch Changes

- @scalar/api-reference@1.19.2

## 0.2.1

### Patch Changes

- Updated dependencies [148966b]
  - @scalar/api-reference@1.19.1

## 0.2.0

### Minor Changes

- 7fb8273: Migrate to @scalar/openapi-parser

### Patch Changes

- Updated dependencies [7b31aa3]
- Updated dependencies [6036d25]
- Updated dependencies [53eaa1e]
- Updated dependencies [7fb8273]
  - @scalar/api-reference@1.19.0

## 0.1.51

### Patch Changes

- cecf074: Migrate to oas utils for basic spec operations
- Updated dependencies [cecf074]
  - @scalar/api-reference@1.18.7

## 0.1.50

### Patch Changes

- Updated dependencies [c1410e7]
  - @scalar/api-reference@1.18.6

## 0.1.49

### Patch Changes

- 5cf4afa: style: replace resize observer with css container queries
- Updated dependencies [5cf4afa]
  - @scalar/api-reference@1.18.5

## 0.1.48

### Patch Changes

- Updated dependencies [b0bd55d]
  - @scalar/api-reference@1.18.4

## 0.1.47

### Patch Changes

- Updated dependencies [5ffe3b6]
- Updated dependencies [bc9f965]
  - @scalar/api-reference@1.18.3

## 0.1.46

### Patch Changes

- ddc9b17: fix: re-added moving the components css into js so importing the css file is no longer needed
- ef3a015: chore: update to typescript 5.4
- Updated dependencies [ddc9b17]
- Updated dependencies [775646a]
- Updated dependencies [ef3a015]
  - @scalar/api-reference@1.18.2

## 0.1.45

### Patch Changes

- @scalar/api-reference@1.18.1

## 0.1.44

### Patch Changes

- Updated dependencies [ad2b95a]
- Updated dependencies [ad2b95a]
  - @scalar/api-reference@1.18.0

## 0.1.43

### Patch Changes

- Updated dependencies [f39516c]
- Updated dependencies [8b2558a]
- Updated dependencies [ad80db9]
- Updated dependencies [2e9218f]
  - @scalar/api-reference@1.17.16

## 0.1.42

### Patch Changes

- Updated dependencies [3b672cc]
- Updated dependencies [0f76d3d]
  - @scalar/api-reference@1.17.15

## 0.1.41

### Patch Changes

- Updated dependencies [fd0af3c]
  - @scalar/api-reference@1.17.14

## 0.1.40

### Patch Changes

- Updated dependencies [5bf377e]
- Updated dependencies [c5e8b13]
  - @scalar/api-reference@1.17.13

## 0.1.39

### Patch Changes

- Updated dependencies [e0eacb2]
- Updated dependencies [db7762c]
- Updated dependencies [5bc2ebf]
  - @scalar/api-reference@1.17.12

## 0.1.38

### Patch Changes

- @scalar/api-reference@1.17.11

## 0.1.37

### Patch Changes

- Updated dependencies [d8d8341]
  - @scalar/api-reference@1.17.10

## 0.1.36

### Patch Changes

- Updated dependencies [6857b8d]
  - @scalar/api-reference@1.17.9

## 0.1.35

### Patch Changes

- @scalar/api-reference@1.17.8

## 0.1.34

### Patch Changes

- d2728c8: fix: theme fixes
- Updated dependencies [55b9633]
- Updated dependencies [c103201]
- Updated dependencies [31d12a7]
- Updated dependencies [36630da]
  - @scalar/api-reference@1.17.7

## 0.1.33

### Patch Changes

- Updated dependencies [b9523b7]
  - @scalar/api-reference@1.17.4

## 0.1.32

### Patch Changes

- Updated dependencies [1669b27]
- Updated dependencies [d96253a]
- Updated dependencies [1669b27]
- Updated dependencies [9d43b0a]
- Updated dependencies [a64c389]
- Updated dependencies [7ea052b]
  - @scalar/api-reference@1.17.3

## 0.1.31

### Patch Changes

- c6b95ca: chore: upgrade from Vite 4 to Vite 5
- Updated dependencies [0133f86]
- Updated dependencies [c6b95ca]
  - @scalar/api-reference@1.17.2

## 0.1.30

### Patch Changes

- @scalar/api-reference@1.17.1

## 0.1.29

### Patch Changes

- Updated dependencies [cd3068a]
  - @scalar/api-reference@1.17.0

## 0.1.28

### Patch Changes

- Updated dependencies [9f5fdf5]
- Updated dependencies [5b3f7d9]
  - @scalar/api-reference@1.16.3

## 0.1.27

### Patch Changes

- Updated dependencies [4fb6af9]
- Updated dependencies [dc7b97c]
  - @scalar/api-reference@1.16.2

## 0.1.26

### Patch Changes

- Updated dependencies [997568b]
  - @scalar/api-reference@1.16.1

## 0.1.25

### Patch Changes

- Updated dependencies [e0faebb]
- Updated dependencies [92a8b9f]
- Updated dependencies [230f9fb]
- Updated dependencies [77c62d3]
  - @scalar/api-reference@1.16.0

## 0.1.24

### Patch Changes

- Updated dependencies [27a9e708]
  - @scalar/api-reference@1.15.6

## 0.1.23

### Patch Changes

- @scalar/api-reference@1.15.5

## 0.1.22

### Patch Changes

- Updated dependencies [15738a16]
  - @scalar/api-reference@1.15.4

## 0.1.21

### Patch Changes

- @scalar/api-reference@1.15.3

## 0.1.20

### Patch Changes

- @scalar/api-reference@1.15.2

## 0.1.19

### Patch Changes

- @scalar/api-reference@1.15.1

## 0.1.18

### Patch Changes

- Updated dependencies [612431b4]
- Updated dependencies [26340b12]
  - @scalar/api-reference@1.15.0

## 0.1.17

### Patch Changes

- Updated dependencies [a963f10e]
- Updated dependencies [4db085f4]
- Updated dependencies [d1c085a0]
  - @scalar/api-reference@1.14.10

## 0.1.16

### Patch Changes

- f6396475: fix: typo in Next.js version requirement

## 0.1.15

### Patch Changes

- Updated dependencies [2f7ce4d8]
  - @scalar/api-reference@1.14.9

## 0.1.14

### Patch Changes

- Updated dependencies [d7dbba87]
  - @scalar/api-reference@1.14.8

## 0.1.13

### Patch Changes

- Updated dependencies [ba5b70ce]
  - @scalar/api-reference@1.14.7

## 0.1.12

### Patch Changes

- Updated dependencies [04c0bd9b]
- Updated dependencies [569c104f]
  - @scalar/api-reference@1.14.6

## 0.1.11

### Patch Changes

- 6da73708: feat: handle application/zip responses in the API client
- Updated dependencies [6da73708]
  - @scalar/api-reference@1.14.5

## 0.1.10

### Patch Changes

- @scalar/api-reference@1.14.4

## 0.1.9

### Patch Changes

- Updated dependencies [e9eefff4]
  - @scalar/api-reference@1.14.3

## 0.1.8

### Patch Changes

- Updated dependencies [6caef07c]
  - @scalar/api-reference@1.14.2

## 0.1.7

### Patch Changes

- Updated dependencies [eb4faf8c]
  - @scalar/api-reference@1.14.1

## 0.1.6

### Patch Changes

- Updated dependencies [a244b049]
  - @scalar/api-reference@1.14.0

## 0.1.5

### Patch Changes

- Updated dependencies [3d712d74]
  - @scalar/api-reference@1.13.19

## 0.1.4

### Patch Changes

- b4f66f0b: fix: example spec not loading on mobile
- Updated dependencies [b4f66f0b]
  - @scalar/api-reference@1.13.18

## 0.1.3

### Patch Changes

- Updated dependencies [8ffea2ae]
- Updated dependencies [e073b015]
  - @scalar/api-reference@1.13.17

## 0.1.2

### Patch Changes

- Updated dependencies [fcb2b75b]
- Updated dependencies [8e7fcfa0]
  - @scalar/api-reference@1.13.16

## 0.1.1

### Patch Changes

- ac9e9326: fix: moved next.js adapter to an api route
- 1963d803: chore: allow Next.js 14
- Updated dependencies [706b29f2]
- Updated dependencies [d8fc0544]
- Updated dependencies [55e74b08]
- Updated dependencies [8573da8d]
  - @scalar/api-reference@1.13.15

## 0.1.0

### Minor Changes

- 4dc7cfb7: feat: added Next.js component wrapper for @scalar/api-reference

### Patch Changes

- Updated dependencies [455deefe]
- Updated dependencies [75e1cdf8]
  - @scalar/api-reference@1.13.14
