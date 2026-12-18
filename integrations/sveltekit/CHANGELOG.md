# @scalar/sveltekit

## 0.3.51

No changes in this release.

## 0.3.50

No changes in this release.

## 0.3.49

No changes in this release.

## 0.3.48

No changes in this release.

## 0.3.47

### Patch Changes

- [#11352](https://github.com/scalar/scalar/pull/11352): Plugins can add named themes to the list of available themes with a new `themes` slot. Select one with `theme: '<slug>'`; it renders on top of the default theme in the same layer as the built-in themes, so `customCss` still overrides it, and the developer tools theme picker lists it first. Built-in theme names are reserved, and an unknown `theme` now renders the default theme with a warning instead of being rewritten to `'default'` when the configuration is parsed. `ScalarThemeSwatches` takes an optional `baseCss` for the colors a partial theme leaves out.

  Nuxt's bundled palette uses the same theme registry, so a theme selected in `ScalarApiReference` can supply its own colors.

  Docusaurus uses its bundled palette by default. A selected plugin theme follows the site's light and dark setting. In Hono, Next.js, SvelteKit, FastAPI, Django Ninja, and NestJS, plugin themes selected in the developer tools also apply to cards and sidebars.

## 0.3.46

No changes in this release.

## 0.3.45

No changes in this release.

## 0.3.44

No changes in this release.

## 0.3.43

No changes in this release.

## 0.3.42

No changes in this release.

## 0.3.41

No changes in this release.

## 0.3.40

No changes in this release.

## 0.3.39

No changes in this release.

## 0.3.38

No changes in this release.

## 0.3.37

No changes in this release.

## 0.3.36

## 0.3.35

## 0.3.34

## 0.3.33

## 0.3.32

## 0.3.31

## 0.3.30

## 0.3.29

## 0.3.28

### Patch Changes

- [#10478](https://github.com/scalar/scalar/pull/10478): Support SvelteKit 3 while retaining compatibility with SvelteKit 2.

## 0.3.27

## 0.3.26

## 0.3.25

## 0.3.24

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

## 0.3.23

## 0.3.22

## 0.3.21

## 0.3.20

## 0.3.19

## 0.3.18

## 0.3.17

## 0.3.16

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.3.15

## 0.3.14

## 0.3.13

## 0.3.12

## 0.3.11

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.3.10

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.3.9

## 0.3.8

## 0.3.7

## 0.3.6

## 0.3.5

## 0.3.4

## 0.3.3

## 0.3.2

## 0.3.1

## 0.3.0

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

## 0.2.20

## 0.2.19

## 0.2.18

## 0.2.17

## 0.2.16

## 0.2.15

## 0.2.14

## 0.2.13

## 0.2.12

## 0.2.11

## 0.2.10

## 0.2.9

### Patch Changes

- [#8873](https://github.com/scalar/scalar/pull/8873): refactor: migrate integrations to client-side rendering package

## 0.2.8

## 0.2.7

## 0.2.6

## 0.2.5

## 0.2.4

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.2.3

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.3**

## 0.2.2

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.2**

## 0.2.1

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.1**

## 0.2.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.1.52

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.45**

## 0.1.51

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.44**

## 0.1.50

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.43**

## 0.1.49

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.42**

## 0.1.48

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.41**

## 0.1.47

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.40**

## 0.1.46

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.39**

## 0.1.45

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.38**

## 0.1.44

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.37**

## 0.1.43

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.36**

## 0.1.42

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.35**

## 0.1.41

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.34**

## 0.1.40

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.33**

## 0.1.39

### Patch Changes

- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

## 0.1.38

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.32**

## 0.1.37

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.31**

## 0.1.36

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.30**

## 0.1.35

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.29**

## 0.1.34

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.28**

## 0.1.33

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.27

## 0.1.32

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.26

## 0.1.31

### Patch Changes

- Updated dependencies [[`daa5df4`](https://github.com/scalar/scalar/commit/daa5df45386fa2305275fbf0a7bbcede6bcf9edc)]:
  - @scalar/core@0.3.25

## 0.1.30

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.24

## 0.1.29

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.23

## 0.1.28

### Patch Changes

- Updated dependencies [[`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/core@0.3.22

## 0.1.27

### Patch Changes

- [#7119](https://github.com/scalar/scalar/pull/7119) [`88a2eb6`](https://github.com/scalar/scalar/commit/88a2eb6a1c33cde2815a01b26612f39c89a1d5e7) Thanks [@marcalexiei](https://github.com/marcalexiei)! - feat(sveltekit): make `ScalarApiReference` return a synchronous route handler

- Updated dependencies []:
  - @scalar/core@0.3.21

## 0.1.26

### Patch Changes

- @scalar/core@0.3.20

## 0.1.25

### Patch Changes

- Updated dependencies [1e01464]
  - @scalar/core@0.3.19

## 0.1.24

### Patch Changes

- @scalar/core@0.3.18

## 0.1.23

### Patch Changes

- Updated dependencies [fd2c4ba]
  - @scalar/core@0.3.17

## 0.1.22

### Patch Changes

- @scalar/core@0.3.16

## 0.1.21

### Patch Changes

- @scalar/core@0.3.15

## 0.1.20

### Patch Changes

- @scalar/core@0.3.14

## 0.1.19

### Patch Changes

- Updated dependencies [5f022b5]
  - @scalar/core@0.3.13

## 0.1.18

### Patch Changes

- Updated dependencies [7dfbe9e]
  - @scalar/core@0.3.12

## 0.1.17

### Patch Changes

- @scalar/core@0.3.11

## 0.1.16

### Patch Changes

- @scalar/core@0.3.10

## 0.1.15

### Patch Changes

- 44aecdd: feat: set default \_integration to svelte
  - @scalar/core@0.3.9

## 0.1.14

### Patch Changes

- @scalar/core@0.3.8

## 0.1.13

### Patch Changes

- Updated dependencies [66347d4]
  - @scalar/core@0.3.7

## 0.1.12

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/core@0.3.6

## 0.1.11

### Patch Changes

- @scalar/core@0.3.5

## 0.1.10

### Patch Changes

- @scalar/core@0.3.4

## 0.1.9

### Patch Changes

- 161733e: docs: new README

## 0.1.8

### Patch Changes

- 6ead9cd: chore: remove unused dependencies
- 4156f1d: Expand workspace store integration
  - @scalar/core@0.3.3

## 0.1.7

### Patch Changes

- @scalar/core@0.3.2
- @scalar/types@0.2.2

## 0.1.6

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/types@0.2.1
  - @scalar/core@0.3.1

## 0.1.5

### Patch Changes

- Updated dependencies [483ca93]
  - @scalar/types@0.2.0
  - @scalar/core@0.3.0

## 0.1.4

### Patch Changes

- Updated dependencies [be8a6ec]
  - @scalar/types@0.1.16
  - @scalar/core@0.2.16

## 0.1.3

### Patch Changes

- Updated dependencies [f711ab5]
- Updated dependencies [0222ad4]
- Updated dependencies [cb9428c]
- Updated dependencies [67aa0f4]
  - @scalar/types@0.1.15
  - @scalar/core@0.2.15

## 0.1.2

### Patch Changes

- Updated dependencies [8c7bad8]
  - @scalar/types@0.1.14
  - @scalar/core@0.2.14

## 0.1.1

### Patch Changes

- e8457cb: Unify themes across scalar. Cleanup interface and remove CJS build.
- Updated dependencies [e8457cb]
  - @scalar/types@0.1.13
  - @scalar/core@0.2.13

## 0.1.0

### Minor Changes

- 62c4ce3: feat: SvelteKit API Reference integration

### Patch Changes

- Updated dependencies [62c4ce3]
  - @scalar/types@0.1.12
  - @scalar/core@0.2.12
