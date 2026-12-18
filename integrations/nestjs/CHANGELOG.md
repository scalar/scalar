# @scalar/nestjs-api-reference

## 1.2.51

No changes in this release.

## 1.2.50

No changes in this release.

## 1.2.49

No changes in this release.

## 1.2.48

No changes in this release.

## 1.2.47

### Patch Changes

- [#11352](https://github.com/scalar/scalar/pull/11352): Plugins can add named themes to the list of available themes with a new `themes` slot. Select one with `theme: '<slug>'`; it renders on top of the default theme in the same layer as the built-in themes, so `customCss` still overrides it, and the developer tools theme picker lists it first. Built-in theme names are reserved, and an unknown `theme` now renders the default theme with a warning instead of being rewritten to `'default'` when the configuration is parsed. `ScalarThemeSwatches` takes an optional `baseCss` for the colors a partial theme leaves out.

  Nuxt's bundled palette uses the same theme registry, so a theme selected in `ScalarApiReference` can supply its own colors.

  Docusaurus uses its bundled palette by default. A selected plugin theme follows the site's light and dark setting. In Hono, Next.js, SvelteKit, FastAPI, Django Ninja, and NestJS, plugin themes selected in the developer tools also apply to cards and sidebars.

## 1.2.46

No changes in this release.

## 1.2.45

No changes in this release.

## 1.2.44

No changes in this release.

## 1.2.43

No changes in this release.

## 1.2.42

No changes in this release.

## 1.2.41

No changes in this release.

## 1.2.40

No changes in this release.

## 1.2.39

No changes in this release.

## 1.2.38

No changes in this release.

## 1.2.37

No changes in this release.

## 1.2.36

## 1.2.35

### Patch Changes

- [#10837](https://github.com/scalar/scalar/pull/10837): Set the `text/html` content type before sending the API reference, so the page renders with `@nestjs/platform-node`, whose `send()` treats strings as plain text.

## 1.2.34

## 1.2.33

## 1.2.32

## 1.2.31

## 1.2.30

## 1.2.29

### Patch Changes

- [#10513](https://github.com/scalar/scalar/pull/10513): Document browser-loaded plugins with NestJS and add a custom extension example.

## 1.2.28

## 1.2.27

## 1.2.26

## 1.2.25

## 1.2.24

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

## 1.2.23

## 1.2.22

## 1.2.21

## 1.2.20

## 1.2.19

## 1.2.18

## 1.2.17

## 1.2.16

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 1.2.15

## 1.2.14

## 1.2.13

## 1.2.12

## 1.2.11

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 1.2.10

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 1.2.9

## 1.2.8

## 1.2.7

## 1.2.6

## 1.2.5

## 1.2.4

## 1.2.3

## 1.2.2

## 1.2.1

## 1.2.0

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

## 1.1.20

## 1.1.19

## 1.1.18

## 1.1.17

## 1.1.16

## 1.1.15

## 1.1.14

## 1.1.13

## 1.1.12

## 1.1.11

## 1.1.10

## 1.1.9

### Patch Changes

- [#8873](https://github.com/scalar/scalar/pull/8873): refactor: migrate integrations to client-side rendering package

## 1.1.8

## 1.1.7

## 1.1.6

## 1.1.5

## 1.1.4

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 1.1.3

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.3**

## 1.1.2

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.2**

## 1.1.1

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.1**

## 1.1.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 1.0.31

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.45**

## 1.0.30

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.44**

## 1.0.29

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.43**

## 1.0.28

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.42**

## 1.0.27

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.41**

## 1.0.26

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.40**

## 1.0.25

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.39**

## 1.0.24

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.38**

## 1.0.23

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.37**

## 1.0.22

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.36**

## 1.0.21

### Patch Changes

- [#7938](https://github.com/scalar/scalar/pull/7938): fix: use named instead of star exports

#### Updated Dependencies

- **@scalar/core@0.3.35**

## 1.0.20

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.34**

## 1.0.19

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.33**

## 1.0.18

### Patch Changes

- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

## 1.0.17

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.32**

## 1.0.16

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.31**

## 1.0.15

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.30**

## 1.0.14

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.29**

## 1.0.13

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.28**

## 1.0.12

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.27

## 1.0.11

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.26

## 1.0.10

### Patch Changes

- Updated dependencies [[`daa5df4`](https://github.com/scalar/scalar/commit/daa5df45386fa2305275fbf0a7bbcede6bcf9edc)]:
  - @scalar/core@0.3.25

## 1.0.9

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.24

## 1.0.8

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.23

## 1.0.7

### Patch Changes

- [#7241](https://github.com/scalar/scalar/pull/7241) [`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d) Thanks [@hanspagel](https://github.com/hanspagel)! - chore: use "current" not "latest" scalar registry url

- Updated dependencies [[`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/core@0.3.22

## 1.0.6

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.21

## 1.0.5

### Patch Changes

- @scalar/core@0.3.20

## 1.0.4

### Patch Changes

- Updated dependencies [1e01464]
  - @scalar/core@0.3.19

## 1.0.3

### Patch Changes

- @scalar/core@0.3.18

## 1.0.2

### Patch Changes

- Updated dependencies [fd2c4ba]
  - @scalar/core@0.3.17

## 1.0.1

### Patch Changes

- @scalar/core@0.3.16

## 1.0.0

### Major Changes

- 2c9c54c: feat!: pure ESM distribution

### Patch Changes

- @scalar/core@0.3.15

## 0.5.14

### Patch Changes

- Updated dependencies [50032be]
  - @scalar/types@0.2.13

## 0.5.13

### Patch Changes

- 5f022b5: feat: use registry.scalar.com URLs as example
- Updated dependencies [6a88108]
  - @scalar/types@0.2.12

## 0.5.12

### Patch Changes

- Updated dependencies [ccf875a]
- Updated dependencies [94d6d0c]
  - @scalar/types@0.2.11

## 0.5.11

### Patch Changes

- Updated dependencies [fb62e1b]
  - @scalar/types@0.2.10

## 0.5.10

### Patch Changes

- Updated dependencies [591562f]
  - @scalar/types@0.2.9

## 0.5.9

### Patch Changes

- Updated dependencies [c10e191]
  - @scalar/types@0.2.8

## 0.5.8

### Patch Changes

- a7f0209: feat: render title option
- Updated dependencies [ad2e3e6]
  - @scalar/types@0.2.7

## 0.5.7

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/types@0.2.6

## 0.5.6

### Patch Changes

- @scalar/types@0.2.5

## 0.5.5

### Patch Changes

- Updated dependencies [1468280]
  - @scalar/types@0.2.4

## 0.5.4

### Patch Changes

- 161733e: docs: new README

## 0.5.3

### Patch Changes

- Updated dependencies [221e35f]
  - @scalar/types@0.2.3

## 0.5.2

### Patch Changes

- @scalar/types@0.2.2

## 0.5.1

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/types@0.2.1

## 0.5.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- Updated dependencies [483ca93]
  - @scalar/types@0.2.0

## 0.4.16

### Patch Changes

- Updated dependencies [be8a6ec]
  - @scalar/types@0.1.16

## 0.4.15

### Patch Changes

- Updated dependencies [f711ab5]
- Updated dependencies [0222ad4]
- Updated dependencies [cb9428c]
- Updated dependencies [67aa0f4]
  - @scalar/types@0.1.15

## 0.4.14

### Patch Changes

- Updated dependencies [8c7bad8]
  - @scalar/types@0.1.14

## 0.4.13

### Patch Changes

- Updated dependencies [e8457cb]
  - @scalar/types@0.1.13

## 0.4.12

### Patch Changes

- Updated dependencies [62c4ce3]
  - @scalar/types@0.1.12

## 0.4.11

### Patch Changes

- Updated dependencies [eb4854d]
  - @scalar/types@0.1.11

## 0.4.10

### Patch Changes

- @scalar/types@0.1.10

## 0.4.9

### Patch Changes

- Updated dependencies [17e7d02]
  - @scalar/types@0.1.9

## 0.4.8

### Patch Changes

- Updated dependencies [feaa314]
  - @scalar/types@0.1.8

## 0.4.7

### Patch Changes

- Updated dependencies [9def02e]
- Updated dependencies [3745d77]
  - @scalar/types@0.1.7

## 0.4.6

### Patch Changes

- Updated dependencies [3783345]
  - @scalar/types@0.1.6

## 0.4.5

### Patch Changes

- Updated dependencies [e09dab3]
- Updated dependencies [04e27a1]
  - @scalar/types@0.1.5

## 0.4.4

### Patch Changes

- eccf147: fix: configuration has too many required attributes
- Updated dependencies [8efedf3]
- Updated dependencies [82a4ba8]
- Updated dependencies [57feba6]
  - @scalar/types@0.1.4

## 0.4.3

### Patch Changes

- Updated dependencies [543a16c]
- Updated dependencies [57e96a0]
  - @scalar/types@0.1.3

## 0.4.2

### Patch Changes

- 2047bf6: fix: apply the previous fix to the nestjs express integration as well
- 28197f4: fix: missing app.service nest.js playground import
- Updated dependencies [7a8965c]
- Updated dependencies [49dffff]
  - @scalar/types@0.1.2

## 0.4.1

### Patch Changes

- Updated dependencies [39c0f47]
  - @scalar/types@0.1.1

## 0.4.0

### Minor Changes

- 5f9a8a2: feat!: remove the spec prefix, make content and url top-level attributes

### Patch Changes

- Updated dependencies [5f9a8a2]
  - @scalar/types@0.1.0

## 0.3.191

### Patch Changes

- Updated dependencies [fc6a45e]
  - @scalar/types@0.0.41

## 0.3.190

### Patch Changes

- Updated dependencies [4d03e0f]
  - @scalar/types@0.0.40

## 0.3.189

### Patch Changes

- Updated dependencies [bab7990]
- Updated dependencies [2c621d4]
  - @scalar/types@0.0.39

## 0.3.188

### Patch Changes

- Updated dependencies [7f1a40e]
  - @scalar/types@0.0.38

## 0.3.187

### Patch Changes

- Updated dependencies [89d8b75]
- Updated dependencies [8a04b8d]
  - @scalar/types@0.0.37

## 0.3.186

### Patch Changes

- Updated dependencies [4db5161]
  - @scalar/types@0.0.36

## 0.3.185

### Patch Changes

- c10bbf5: chore: code style
- Updated dependencies [946a5df]
- Updated dependencies [cf14cbb]
  - @scalar/types@0.0.35

## 0.3.184

### Patch Changes

- @scalar/types@0.0.34

## 0.3.183

### Patch Changes

- 54fdfcb: chore: remove spec wording
- fa6afe8: chore: code formatting
- Updated dependencies [54fdfcb]
- Updated dependencies [fa6afe8]
  - @scalar/types@0.0.33

## 0.3.182

### Patch Changes

- Updated dependencies [f500435]
- Updated dependencies [b5727ef]
- Updated dependencies [34e6f52]
- Updated dependencies [f2b082a]
  - @scalar/types@0.0.32

## 0.3.181

### Patch Changes

- Updated dependencies [a30e7cc]
  - @scalar/types@0.0.31

## 0.3.180

### Patch Changes

- @scalar/types@0.0.30

## 0.3.179

### Patch Changes

- Updated dependencies [be34e7d]
  - @scalar/types@0.0.29

## 0.3.178

### Patch Changes

- Updated dependencies [702c386]
- Updated dependencies [f1f39b0]
  - @scalar/types@0.0.28

## 0.3.177

### Patch Changes

- 0261b6f: chore: move to new integrations/ folder

## 0.3.176

### Patch Changes

- Updated dependencies [b552db5]
  - @scalar/types@0.0.27

## 0.3.175

### Patch Changes

- Updated dependencies [60cd6f1]
- Updated dependencies [60cd6f1]
  - @scalar/types@0.0.26

## 0.3.174

### Patch Changes

- Updated dependencies [c263aaf]
  - @scalar/types@0.0.25

## 0.3.173

### Patch Changes

- Updated dependencies [fbef0c3]
  - @scalar/types@0.0.24

## 0.3.172

### Patch Changes

- Updated dependencies [c2f5f08]
  - @scalar/types@0.0.23

## 0.3.171

### Patch Changes

- Updated dependencies [baaad1c]
- Updated dependencies [c984ac8]
  - @scalar/types@0.0.22

## 0.3.170

### Patch Changes

- Updated dependencies [9d23f95]
  - @scalar/types@0.0.21

## 0.3.169

### Patch Changes

- Updated dependencies [f67c3bc]
  - @scalar/types@0.0.20

## 0.3.168

### Patch Changes

- @scalar/types@0.0.19

## 0.3.167

### Patch Changes

- fb798c8: chore: make OpenAPI document URLs the default, deprecated `content`
- Updated dependencies [fb798c8]
  - @scalar/types@0.0.18

## 0.3.166

### Patch Changes

- @scalar/types@0.0.17

## 0.3.165

### Patch Changes

- dbbe38f: feat: add framework identifier for debugging purposes
- Updated dependencies [dbbe38f]
  - @scalar/types@0.0.16

## 0.3.164

### Patch Changes

- @scalar/types@0.0.15

## 0.3.163

### Patch Changes

- Updated dependencies [e911047]
  - @scalar/types@0.0.14

## 0.3.162

### Patch Changes

- 95351fe: feat: pin cdn version in integrations

## 0.3.161

### Patch Changes

- Updated dependencies [9dc2ab7]
  - @scalar/types@0.0.13

## 0.3.160

### Patch Changes

- Updated dependencies [8f12149]
  - @scalar/types@0.0.12

## 0.3.159

### Patch Changes

- Updated dependencies [f961940]
  - @scalar/types@0.0.11

## 0.3.158

### Patch Changes

- @scalar/types@0.0.10

## 0.3.157

### Patch Changes

- 70b318e: chore: move `express` and `@scalar/api-reference` to `devDependencies`

## 0.3.156

### Patch Changes

- @scalar/api-reference@1.25.17

## 0.3.155

### Patch Changes

- @scalar/api-reference@1.25.16

## 0.3.154

### Patch Changes

- Updated dependencies [c1d39c5]
  - @scalar/api-reference@1.25.15

## 0.3.153

### Patch Changes

- @scalar/api-reference@1.25.14

## 0.3.152

### Patch Changes

- Updated dependencies [9486091]
  - @scalar/api-reference@1.25.13

## 0.3.151

### Patch Changes

- Updated dependencies [099233d]
- Updated dependencies [9d88423]
- Updated dependencies [e15b021]
  - @scalar/api-reference@1.25.12

## 0.3.150

### Patch Changes

- Updated dependencies [e6cc267]
- Updated dependencies [0fc3460]
- Updated dependencies [dc9aff2]
  - @scalar/api-reference@1.25.11

## 0.3.149

### Patch Changes

- Updated dependencies [f8920be]
- Updated dependencies [a07cfc8]
- Updated dependencies [1e41dfe]
- Updated dependencies [7d988b6]
- Updated dependencies [023ca15]
- Updated dependencies [85872b6]
- Updated dependencies [ad89ca3]
  - @scalar/api-reference@1.25.10

## 0.3.148

### Patch Changes

- Updated dependencies [f931ac7]
- Updated dependencies [ae421ea]
- Updated dependencies [8ac7d00]
  - @scalar/api-reference@1.25.9

## 0.3.147

### Patch Changes

- Updated dependencies [7595fc5]
- Updated dependencies [18744d4]
- Updated dependencies [e67f5a8]
- Updated dependencies [725dfa0]
- Updated dependencies [fdd6d16]
  - @scalar/api-reference@1.25.8

## 0.3.146

### Patch Changes

- Updated dependencies [f8f8787]
  - @scalar/api-reference@1.25.7

## 0.3.145

### Patch Changes

- Updated dependencies [5138b03]
  - @scalar/api-reference@1.25.6

## 0.3.144

### Patch Changes

- @scalar/api-reference@1.25.5

## 0.3.143

### Patch Changes

- Updated dependencies [abb8ddd]
  - @scalar/api-reference@1.25.4

## 0.3.142

### Patch Changes

- @scalar/api-reference@1.25.3

## 0.3.141

### Patch Changes

- @scalar/api-reference@1.25.2

## 0.3.140

### Patch Changes

- @scalar/api-reference@1.25.1

## 0.3.139

### Patch Changes

- Updated dependencies [78db8f5]
  - @scalar/api-reference@1.25.0

## 0.3.138

### Patch Changes

- @scalar/api-reference@1.24.77

## 0.3.137

### Patch Changes

- Updated dependencies [48693d7]
- Updated dependencies [a9f3005]
  - @scalar/api-reference@1.24.76

## 0.3.136

### Patch Changes

- Updated dependencies [c220358]
- Updated dependencies [ee0c360]
  - @scalar/api-reference@1.24.75

## 0.3.135

### Patch Changes

- Updated dependencies [476f3e7]
- Updated dependencies [c450bb3]
- Updated dependencies [8411bb1]
  - @scalar/api-reference@1.24.74

## 0.3.134

### Patch Changes

- Updated dependencies [58e5912]
  - @scalar/api-reference@1.24.73

## 0.3.133

### Patch Changes

- Updated dependencies [55a3265]
  - @scalar/api-reference@1.24.72

## 0.3.132

### Patch Changes

- Updated dependencies [2f6180a]
- Updated dependencies [17e06de]
  - @scalar/api-reference@1.24.71

## 0.3.131

### Patch Changes

- Updated dependencies [9df93c1]
  - @scalar/api-reference@1.24.70

## 0.3.130

### Patch Changes

- Updated dependencies [9cc6311]
  - @scalar/api-reference@1.24.69

## 0.3.129

### Patch Changes

- @scalar/api-reference@1.24.68

## 0.3.128

### Patch Changes

- @scalar/api-reference@1.24.67

## 0.3.127

### Patch Changes

- @scalar/api-reference@1.24.66

## 0.3.126

### Patch Changes

- @scalar/api-reference@1.24.65

## 0.3.125

### Patch Changes

- @scalar/api-reference@1.24.64

## 0.3.124

### Patch Changes

- @scalar/api-reference@1.24.63

## 0.3.123

### Patch Changes

- @scalar/api-reference@1.24.62

## 0.3.122

### Patch Changes

- @scalar/api-reference@1.24.61

## 0.3.121

### Patch Changes

- @scalar/api-reference@1.24.60

## 0.3.120

### Patch Changes

- @scalar/api-reference@1.24.59

## 0.3.119

### Patch Changes

- Updated dependencies [81b330e]
- Updated dependencies [201b661]
- Updated dependencies [0bea5b6]
  - @scalar/api-reference@1.24.58

## 0.3.118

### Patch Changes

- @scalar/api-reference@1.24.57

## 0.3.117

### Patch Changes

- Updated dependencies [240a618]
  - @scalar/api-reference@1.24.56

## 0.3.116

### Patch Changes

- Updated dependencies [05c1360]
  - @scalar/api-reference@1.24.55

## 0.3.115

### Patch Changes

- @scalar/api-reference@1.24.54

## 0.3.114

### Patch Changes

- @scalar/api-reference@1.24.53

## 0.3.113

### Patch Changes

- Updated dependencies [5ebcee3]
  - @scalar/api-reference@1.24.52

## 0.3.112

### Patch Changes

- Updated dependencies [401446c]
  - @scalar/api-reference@1.24.51

## 0.3.111

### Patch Changes

- @scalar/api-reference@1.24.50

## 0.3.110

### Patch Changes

- Updated dependencies [d894fb7]
- Updated dependencies [cf92fab]
  - @scalar/api-reference@1.24.49

## 0.3.109

### Patch Changes

- Updated dependencies [7076725]
  - @scalar/api-reference@1.24.48

## 0.3.108

### Patch Changes

- Updated dependencies [c144aea]
- Updated dependencies [5271732]
- Updated dependencies [af5b342]
  - @scalar/api-reference@1.24.47

## 0.3.107

### Patch Changes

- @scalar/api-reference@1.24.46

## 0.3.106

### Patch Changes

- @scalar/api-reference@1.24.45

## 0.3.105

### Patch Changes

- @scalar/api-reference@1.24.44

## 0.3.104

### Patch Changes

- Updated dependencies [3f579d8]
  - @scalar/api-reference@1.24.43

## 0.3.103

### Patch Changes

- Updated dependencies [274af41]
  - @scalar/api-reference@1.24.42

## 0.3.102

### Patch Changes

- @scalar/api-reference@1.24.41

## 0.3.101

### Patch Changes

- Updated dependencies [e285a6b]
- Updated dependencies [4023d52]
- Updated dependencies [2f10a39]
- Updated dependencies [c2ac68a]
- Updated dependencies [fc096b6]
- Updated dependencies [1961751]
  - @scalar/api-reference@1.24.40

## 0.3.100

### Patch Changes

- Updated dependencies [0ac627d]
- Updated dependencies [9840fdd]
  - @scalar/api-reference@1.24.39

## 0.3.99

### Patch Changes

- @scalar/api-reference@1.24.38

## 0.3.98

### Patch Changes

- Updated dependencies [e649da6]
  - @scalar/api-reference@1.24.37

## 0.3.97

### Patch Changes

- @scalar/api-reference@1.24.36

## 0.3.96

### Patch Changes

- Updated dependencies [0a33194]
  - @scalar/api-reference@1.24.35

## 0.3.95

### Patch Changes

- @scalar/api-reference@1.24.34

## 0.3.94

### Patch Changes

- @scalar/api-reference@1.24.33

## 0.3.93

### Patch Changes

- @scalar/api-reference@1.24.32

## 0.3.92

### Patch Changes

- Updated dependencies [7662097]
- Updated dependencies [f8982ed]
  - @scalar/api-reference@1.24.31

## 0.3.91

### Patch Changes

- Updated dependencies [b4d6d4a]
  - @scalar/api-reference@1.24.30

## 0.3.90

### Patch Changes

- Updated dependencies [ebf1ee9]
- Updated dependencies [613def2]
  - @scalar/api-reference@1.24.29

## 0.3.89

### Patch Changes

- @scalar/api-reference@1.24.28

## 0.3.88

### Patch Changes

- @scalar/api-reference@1.24.27

## 0.3.87

### Patch Changes

- @scalar/api-reference@1.24.26

## 0.3.86

### Patch Changes

- Updated dependencies [429e928]
  - @scalar/api-reference@1.24.25

## 0.3.85

### Patch Changes

- Updated dependencies [bbbabe6]
  - @scalar/api-reference@1.24.24

## 0.3.84

### Patch Changes

- Updated dependencies [b87617c]
- Updated dependencies [975e555]
- Updated dependencies [646dab2]
- Updated dependencies [7f4d22e]
- Updated dependencies [a32f137]
  - @scalar/api-reference@1.24.23

## 0.3.83

### Patch Changes

- @scalar/api-reference@1.24.22

## 0.3.82

### Patch Changes

- Updated dependencies [cefe804]
- Updated dependencies [4861362]
- Updated dependencies [cefe804]
- Updated dependencies [4126c40]
  - @scalar/api-reference@1.24.21

## 0.3.81

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5
- Updated dependencies [94e68ab]
  - @scalar/api-reference@1.24.20

## 0.3.80

### Patch Changes

- Updated dependencies [b981770]
- Updated dependencies [89afbcf]
- Updated dependencies [06471ed]
- Updated dependencies [06471ed]
  - @scalar/api-reference@1.24.19

## 0.3.79

### Patch Changes

- @scalar/api-reference@1.24.18

## 0.3.78

### Patch Changes

- @scalar/api-reference@1.24.17

## 0.3.77

### Patch Changes

- Updated dependencies [716811f]
- Updated dependencies [5812c2f]
- Updated dependencies [ee5fdee]
  - @scalar/api-reference@1.24.16

## 0.3.76

### Patch Changes

- Updated dependencies [d7a011a]
- Updated dependencies [40d7c3d]
  - @scalar/api-reference@1.24.15

## 0.3.75

### Patch Changes

- Updated dependencies [fb9baa5]
  - @scalar/api-reference@1.24.14

## 0.3.74

### Patch Changes

- Updated dependencies [5e92eab]
  - @scalar/api-reference@1.24.13

## 0.3.73

### Patch Changes

- Updated dependencies [bcbcfc5]
  - @scalar/api-reference@1.24.12

## 0.3.72

### Patch Changes

- Updated dependencies [f03b626]
  - @scalar/api-reference@1.24.11

## 0.3.71

### Patch Changes

- Updated dependencies [d982f18]
  - @scalar/api-reference@1.24.10

## 0.3.70

### Patch Changes

- @scalar/api-reference@1.24.9

## 0.3.69

### Patch Changes

- @scalar/api-reference@1.24.8

## 0.3.68

### Patch Changes

- Updated dependencies [43f0d4b]
  - @scalar/api-reference@1.24.7

## 0.3.67

### Patch Changes

- a2cb3c3: Migrate away from unintended peer dependencies
- Updated dependencies [a2cb3c3]
  - @scalar/api-reference@1.24.6

## 0.3.66

### Patch Changes

- Updated dependencies [ee584b9]
  - @scalar/api-reference@1.24.5

## 0.3.65

### Patch Changes

- @scalar/api-reference@1.24.4

## 0.3.64

### Patch Changes

- e0fc110: chore: patch bump all package
- Updated dependencies [e0fc110]
- Updated dependencies [f0acc89]
  - @scalar/api-reference@1.24.3

## 0.3.63

### Patch Changes

- 6fbb57e: feat: release all the packages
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

- Updated dependencies [d70bda7]
  - @scalar/api-reference@1.20.11

## 0.2.18

### Patch Changes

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

## 0.1.74

### Patch Changes

- cecf074: Migrate to oas utils for basic spec operations
- Updated dependencies [cecf074]
  - @scalar/api-reference@1.18.7

## 0.1.73

### Patch Changes

- Updated dependencies [c1410e7]
  - @scalar/api-reference@1.18.6

## 0.1.72

### Patch Changes

- 5cf4afa: style: replace resize observer with css container queries
- Updated dependencies [5cf4afa]
  - @scalar/api-reference@1.18.5

## 0.1.71

### Patch Changes

- Updated dependencies [b0bd55d]
  - @scalar/api-reference@1.18.4

## 0.1.70

### Patch Changes

- Updated dependencies [5ffe3b6]
- Updated dependencies [bc9f965]
  - @scalar/api-reference@1.18.3

## 0.1.69

### Patch Changes

- ddc9b17: fix: re-added moving the components css into js so importing the css file is no longer needed
- ef3a015: chore: update to typescript 5.4
- Updated dependencies [ddc9b17]
- Updated dependencies [775646a]
- Updated dependencies [ef3a015]
  - @scalar/api-reference@1.18.2

## 0.1.68

### Patch Changes

- @scalar/api-reference@1.18.1

## 0.1.67

### Patch Changes

- Updated dependencies [ad2b95a]
- Updated dependencies [ad2b95a]
  - @scalar/api-reference@1.18.0

## 0.1.66

### Patch Changes

- Updated dependencies [f39516c]
- Updated dependencies [8b2558a]
- Updated dependencies [ad80db9]
- Updated dependencies [2e9218f]
  - @scalar/api-reference@1.17.16

## 0.1.65

### Patch Changes

- Updated dependencies [3b672cc]
- Updated dependencies [0f76d3d]
  - @scalar/api-reference@1.17.15

## 0.1.64

### Patch Changes

- Updated dependencies [fd0af3c]
  - @scalar/api-reference@1.17.14

## 0.1.63

### Patch Changes

- Updated dependencies [5bf377e]
- Updated dependencies [c5e8b13]
  - @scalar/api-reference@1.17.13

## 0.1.62

### Patch Changes

- Updated dependencies [e0eacb2]
- Updated dependencies [db7762c]
- Updated dependencies [5bc2ebf]
  - @scalar/api-reference@1.17.12

## 0.1.61

### Patch Changes

- @scalar/api-reference@1.17.11

## 0.1.60

### Patch Changes

- Updated dependencies [d8d8341]
  - @scalar/api-reference@1.17.10

## 0.1.59

### Patch Changes

- Updated dependencies [6857b8d]
  - @scalar/api-reference@1.17.9

## 0.1.58

### Patch Changes

- @scalar/api-reference@1.17.8

## 0.1.57

### Patch Changes

- d2728c8: fix: theme fixes
- Updated dependencies [55b9633]
- Updated dependencies [c103201]
- Updated dependencies [31d12a7]
- Updated dependencies [36630da]
  - @scalar/api-reference@1.17.7

## 0.1.56

### Patch Changes

- Updated dependencies [b9523b7]
  - @scalar/api-reference@1.17.4

## 0.1.55

### Patch Changes

- 1669b27: chore: update dependencies
- Updated dependencies [1669b27]
- Updated dependencies [d96253a]
- Updated dependencies [1669b27]
- Updated dependencies [9d43b0a]
- Updated dependencies [a64c389]
- Updated dependencies [7ea052b]
  - @scalar/api-reference@1.17.3

## 0.1.54

### Patch Changes

- c6b95ca: chore: upgrade from Vite 4 to Vite 5
- Updated dependencies [0133f86]
- Updated dependencies [c6b95ca]
  - @scalar/api-reference@1.17.2

## 0.1.53

### Patch Changes

- @scalar/api-reference@1.17.1

## 0.1.52

### Patch Changes

- Updated dependencies [cd3068a]
  - @scalar/api-reference@1.17.0

## 0.1.51

### Patch Changes

- Updated dependencies [9f5fdf5]
- Updated dependencies [5b3f7d9]
  - @scalar/api-reference@1.16.3

## 0.1.50

### Patch Changes

- Updated dependencies [4fb6af9]
- Updated dependencies [dc7b97c]
  - @scalar/api-reference@1.16.2

## 0.1.49

### Patch Changes

- Updated dependencies [997568b]
  - @scalar/api-reference@1.16.1

## 0.1.48

### Patch Changes

- 92a8b9f: chore: update dependencies
- Updated dependencies [e0faebb]
- Updated dependencies [92a8b9f]
- Updated dependencies [230f9fb]
- Updated dependencies [77c62d3]
  - @scalar/api-reference@1.16.0

## 0.1.47

### Patch Changes

- Updated dependencies [27a9e708]
  - @scalar/api-reference@1.15.6

## 0.1.46

### Patch Changes

- @scalar/api-reference@1.15.5

## 0.1.45

### Patch Changes

- Updated dependencies [15738a16]
  - @scalar/api-reference@1.15.4

## 0.1.44

### Patch Changes

- @scalar/api-reference@1.15.3

## 0.1.43

### Patch Changes

- @scalar/api-reference@1.15.2

## 0.1.42

### Patch Changes

- @scalar/api-reference@1.15.1

## 0.1.41

### Patch Changes

- Updated dependencies [612431b4]
- Updated dependencies [26340b12]
  - @scalar/api-reference@1.15.0

## 0.1.40

### Patch Changes

- Updated dependencies [a963f10e]
- Updated dependencies [4db085f4]
- Updated dependencies [d1c085a0]
  - @scalar/api-reference@1.14.10

## 0.1.39

### Patch Changes

- Updated dependencies [2f7ce4d8]
  - @scalar/api-reference@1.14.9

## 0.1.38

### Patch Changes

- Updated dependencies [d7dbba87]
  - @scalar/api-reference@1.14.8

## 0.1.37

### Patch Changes

- Updated dependencies [ba5b70ce]
  - @scalar/api-reference@1.14.7

## 0.1.36

### Patch Changes

- Updated dependencies [04c0bd9b]
- Updated dependencies [569c104f]
  - @scalar/api-reference@1.14.6

## 0.1.35

### Patch Changes

- 6da73708: feat: handle application/zip responses in the API client
- Updated dependencies [6da73708]
  - @scalar/api-reference@1.14.5

## 0.1.34

### Patch Changes

- @scalar/api-reference@1.14.4

## 0.1.33

### Patch Changes

- Updated dependencies [e9eefff4]
  - @scalar/api-reference@1.14.3

## 0.1.32

### Patch Changes

- Updated dependencies [6caef07c]
  - @scalar/api-reference@1.14.2

## 0.1.31

### Patch Changes

- Updated dependencies [eb4faf8c]
  - @scalar/api-reference@1.14.1

## 0.1.30

### Patch Changes

- Updated dependencies [a244b049]
  - @scalar/api-reference@1.14.0

## 0.1.29

### Patch Changes

- Updated dependencies [3d712d74]
  - @scalar/api-reference@1.13.19

## 0.1.28

### Patch Changes

- b4f66f0b: fix: example spec not loading on mobile
- Updated dependencies [b4f66f0b]
  - @scalar/api-reference@1.13.18

## 0.1.27

### Patch Changes

- Updated dependencies [8ffea2ae]
- Updated dependencies [e073b015]
  - @scalar/api-reference@1.13.17

## 0.1.26

### Patch Changes

- Updated dependencies [fcb2b75b]
- Updated dependencies [8e7fcfa0]
  - @scalar/api-reference@1.13.16

## 0.1.25

### Patch Changes

- Updated dependencies [706b29f2]
- Updated dependencies [d8fc0544]
- Updated dependencies [55e74b08]
- Updated dependencies [8573da8d]
  - @scalar/api-reference@1.13.15

## 0.1.24

### Patch Changes

- Updated dependencies [455deefe]
- Updated dependencies [75e1cdf8]
  - @scalar/api-reference@1.13.14

## 0.1.23

### Patch Changes

- 7e0ca478: fix: Restoring missing forward slash between URL and API routes
- Updated dependencies [7e0ca478]
- Updated dependencies [9ca25eda]
- Updated dependencies [e5354121]
  - @scalar/api-reference@1.13.13

## 0.1.22

### Patch Changes

- Updated dependencies [2c7e0b5c]
- Updated dependencies [c3186f9e]
  - @scalar/api-reference@1.13.12

## 0.1.21

### Patch Changes

- Updated dependencies [57f899f2]
- Updated dependencies [cb4093f2]
  - @scalar/api-reference@1.13.11

## 0.1.20

### Patch Changes

- 81543f42: chore: add support for Node 18
- Updated dependencies [c9abbbc0]
- Updated dependencies [81543f42]
- Updated dependencies [cca668a2]
  - @scalar/api-reference@1.13.10

## 0.1.19

### Patch Changes

- Updated dependencies [cb45bb13]
- Updated dependencies [e87a2474]
  - @scalar/api-reference@1.13.9

## 0.1.18

### Patch Changes

- @scalar/api-reference@1.13.7

## 0.1.17

### Patch Changes

- Updated dependencies [b53b28c1]
- Updated dependencies [460e25c0]
  - @scalar/api-reference@1.13.6

## 0.1.16

### Patch Changes

- Updated dependencies [09a27371]
- Updated dependencies [629ebd81]
- Updated dependencies [5ca138ee]
- Updated dependencies [5ca138ee]
- Updated dependencies [b8ce7fd5]
  - @scalar/api-reference@1.13.5

## 0.1.15

### Patch Changes

- Updated dependencies [dae1010a]
  - @scalar/api-reference@1.13.4

## 0.1.14

### Patch Changes

- Updated dependencies [87032eed]
  - @scalar/api-reference@1.13.3

## 0.1.13

### Patch Changes

- 153de346: feat: support fastify platform on nestjs

## 0.1.12

### Patch Changes

- 6d777194: feat: release themes
- Updated dependencies [6d777194]
  - @scalar/api-reference@1.13.2

## 0.1.11

### Patch Changes

- 20790661: feat: add space themes
- Updated dependencies [20790661]
  - @scalar/api-reference@1.13.1

## 0.1.10

### Patch Changes

- 7582e82a: fix: classic layout stylings
- Updated dependencies [5dac9c51]
- Updated dependencies [0e0f34b3]
- Updated dependencies [97cd84e9]
- Updated dependencies [7582e82a]
  - @scalar/api-reference@1.13.0

## 0.1.9

### Patch Changes

- d5d55407: feat: expose dark mode light mode property in config
- 7d502131: fix: add markdown rendering for body schema
- Updated dependencies [d5d55407]
- Updated dependencies [7d502131]
- Updated dependencies [3e7c4cf7]
  - @scalar/api-reference@1.12.9

## 0.1.8

### Patch Changes

- 859977f8: feat: Add dynamic content type selection for request body
- Updated dependencies [859977f8]
  - @scalar/api-reference@1.12.8

## 0.1.7

### Patch Changes

- 0b66933d: fix: declare theme font for buttons and fix regressed font weight
- Updated dependencies [0b66933d]
  - @scalar/api-reference@1.12.7

## 0.1.6

### Patch Changes

- 87ed7f01: fix: markdown second level margin issue
- Updated dependencies [87ed7f01]
  - @scalar/api-reference@1.12.6

## 0.1.5

### Patch Changes

- 4513c725: feat: add intro flare for gradients
- Updated dependencies [4513c725]
  - @scalar/api-reference@1.12.5

## 0.1.4

### Patch Changes

- 06f800cc: fix: regression ui bugs
- Updated dependencies [06f800cc]
  - @scalar/api-reference@1.12.4

## 0.1.3

### Patch Changes

- bf29f8df: fix: add text/plain support
- Updated dependencies [bf29f8df]
  - @scalar/api-reference@1.12.3

## 0.1.2

### Patch Changes

- 0f9791b7: fix: add null check to cookies and proper withCredentials set on cookie addition
- Updated dependencies [0f9791b7]
  - @scalar/api-reference@1.12.2

## 0.1.1

### Patch Changes

- Updated dependencies [54be5027]
- Updated dependencies [6c4d608f]
  - @scalar/api-reference@1.12.1

## 0.1.0

### Minor Changes

- 7211556e: init :)

### Patch Changes

- Updated dependencies [1c4f4c88]
- Updated dependencies [432d16fe]
  - @scalar/api-reference@1.12.0
