# @scalar/docusaurus

## 0.8.73

No changes in this release.

## 0.8.72

No changes in this release.

## 0.8.71

No changes in this release.

## 0.8.70

No changes in this release.

## 0.8.69

### Patch Changes

- [#11352](https://github.com/scalar/scalar/pull/11352): Plugins can add named themes to the list of available themes with a new `themes` slot. Select one with `theme: '<slug>'`; it renders on top of the default theme in the same layer as the built-in themes, so `customCss` still overrides it, and the developer tools theme picker lists it first. Built-in theme names are reserved, and an unknown `theme` now renders the default theme with a warning instead of being rewritten to `'default'` when the configuration is parsed. `ScalarThemeSwatches` takes an optional `baseCss` for the colors a partial theme leaves out.

  Nuxt's bundled palette uses the same theme registry, so a theme selected in `ScalarApiReference` can supply its own colors.

  Docusaurus uses its bundled palette by default. A selected plugin theme follows the site's light and dark setting. In Hono, Next.js, SvelteKit, FastAPI, Django Ninja, and NestJS, plugin themes selected in the developer tools also apply to cards and sidebars.

## 0.8.68

No changes in this release.

## 0.8.67

No changes in this release.

## 0.8.66

No changes in this release.

## 0.8.65

No changes in this release.

## 0.8.64

No changes in this release.

## 0.8.63

No changes in this release.

## 0.8.62

No changes in this release.

## 0.8.61

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.

## 0.8.60

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Support TypeScript 6 builds and compiler API consumers while preserving runtime output and public handler types. Keep Nuxt build tooling on its supported TypeScript 5 compiler.
- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.8.59

No changes in this release.

## 0.8.58

No changes in this release.

## 0.8.57

### Patch Changes

- [#10908](https://github.com/scalar/scalar/pull/10908): Load Scalar only on API reference routes and destroy its instances when leaving, preventing standalone styles from affecting other Docusaurus pages.

  The CDN bundle is no longer injected on every page. Sites using `window.Scalar.createApiReference` outside an API reference route must load the bundle explicitly. Upgrade pinned CDN bundles to a release with `Scalar.releaseUnusedStyles` for cleanup when navigation interrupts loading.

## 0.8.56

## 0.8.55

## 0.8.54

## 0.8.53

## 0.8.52

## 0.8.51

## 0.8.50

### Patch Changes

- [#10505](https://github.com/scalar/scalar/pull/10505): Apply formatting and lint compatibility changes for Biome 2.5.15.
- [#10549](https://github.com/scalar/scalar/pull/10549): Order theme overrides by specificity while preserving existing styles.

## 0.8.49

## 0.8.48

## 0.8.47

## 0.8.46

## 0.8.45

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

- [#10373](https://github.com/scalar/scalar/pull/10373): fix(api-reference): correct selected state, focus ring, target size and reflow of reference controls
  - Client library tabs no longer announce a featured tab as selected while a client picked from "More" is active
  - The response card "Copy example value" button shows a keyboard focus ring again
  - The schema tree toggle keeps its 24px hit box in narrow layouts
  - The schema property copy-link button gets a 24px hit box without changing its layout
  - Heading copy-link buttons no longer widen the page in narrow layouts

  Rename the always-present layout container class and CSS container name from `narrow-references-container` to `references-container`.

## 0.8.44

## 0.8.43

## 0.8.42

## 0.8.41

## 0.8.40

### Patch Changes

- [#10139](https://github.com/scalar/scalar/pull/10139): Use the Docusaurus route type for the API reference configuration.

## 0.8.39

## 0.8.38

## 0.8.37

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.8.36

## 0.8.35

## 0.8.34

## 0.8.33

## 0.8.32

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.8.31

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.8.30

## 0.8.29

## 0.8.28

### Patch Changes

- [#9588](https://github.com/scalar/scalar/pull/9588): Fix function-valued configuration options (like `onBeforeRequest` and the request hooks) being dropped in the Docusaurus integration. Docusaurus JSON-serializes route props, which silently strips functions, so the config is now serialized to JavaScript in the plugin and injected as a script. Exposes a reusable `serializeConfigToJs` helper from `@scalar/client-side-rendering`.

## 0.8.27

## 0.8.26

## 0.8.25

## 0.8.24

## 0.8.23

## 0.8.22

## 0.8.21

## 0.8.20

## 0.8.19

## 0.8.18

## 0.8.17

## 0.8.16

## 0.8.15

## 0.8.14

## 0.8.13

## 0.8.12

## 0.8.11

## 0.8.10

## 0.8.9

## 0.8.8

## 0.8.7

## 0.8.6

## 0.8.5

## 0.8.4

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.8.3

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.7.3**

## 0.8.2

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.7.2**

## 0.8.1

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.7.1**
  - [#8381](https://github.com/scalar/scalar/pull/8381): feat: add mcp config support

## 0.8.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.7.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.7.44

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.10**

## 0.7.43

### Patch Changes

- [#8295](https://github.com/scalar/scalar/pull/8295): fix(docusaurus): remove extra elements around in markdown summary components

#### Updated Dependencies

- **@scalar/types@0.6.9**

## 0.7.42

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.8**
  - [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api

## 0.7.41

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.7**

## 0.7.40

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.6**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

## 0.7.39

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.5**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

## 0.7.38

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.4**
  - [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

## 0.7.37

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.3**

## 0.7.36

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.2**

## 0.7.35

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.1**
  - [#8000](https://github.com/scalar/scalar/pull/8000): fix(agent): change enabled flag to disabled
  - [#7995](https://github.com/scalar/scalar/pull/7995): feat: enable/disable agent scalar

## 0.7.34

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.6.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost

## 0.7.33

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.5.10**

## 0.7.32

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.5.9**
  - [#7866](https://github.com/scalar/scalar/pull/7866): chore: expose har types

## 0.7.31

### Patch Changes

- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

## 0.7.30

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.5.8**

## 0.7.29

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.5.7**

## 0.7.28

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.5.6**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

## 0.7.27

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.5.5**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

## 0.7.26

### Patch Changes

#### Updated Dependencies

- **@scalar/types@0.5.4**
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

## 0.7.25

### Patch Changes

- Updated dependencies [[`bb52d9a`](https://github.com/scalar/scalar/commit/bb52d9a21e53628270bab93c0f03b5731c9c97c6)]:
  - @scalar/types@0.5.3

## 0.7.24

### Patch Changes

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/types@0.5.2

## 0.7.23

### Patch Changes

- Updated dependencies [[`bfd814a`](https://github.com/scalar/scalar/commit/bfd814a4219660face190041cc4845182b56ab03)]:
  - @scalar/types@0.5.1

## 0.7.22

### Patch Changes

- Updated dependencies [[`44aeef0`](https://github.com/scalar/scalar/commit/44aeef01073801165e339163462378b7b62ff68d), [`cbedfab`](https://github.com/scalar/scalar/commit/cbedfab576502069be27ceacbea145a917214e47), [`cbedfab`](https://github.com/scalar/scalar/commit/cbedfab576502069be27ceacbea145a917214e47)]:
  - @scalar/types@0.5.0

## 0.7.21

### Patch Changes

- [#7129](https://github.com/scalar/scalar/pull/7129) [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a) Thanks [@geoffgscott](https://github.com/geoffgscott)! - Simplify ApiReferences state management and migrate to new shared sidebar component. Eliminates the useSidebar and useNav hooks in favour of event bubbling and centralized state management in ApiReference.vue

- Updated dependencies [[`eb022f2`](https://github.com/scalar/scalar/commit/eb022f2c8f93c84a04c0093fefe8a1e05d6ec80d), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461)]:
  - @scalar/types@0.4.0

## 0.7.20

### Patch Changes

- 6accdf9: fix(docusaurus): add style resets for Docusaurus issues
- Updated dependencies [f3e17d8]
  - @scalar/types@0.3.2

## 0.7.19

### Patch Changes

- Updated dependencies [1e01464]
  - @scalar/types@0.3.1

## 0.7.18

### Patch Changes

- Updated dependencies [008a0f3]
  - @scalar/types@0.3.0

## 0.7.17

### Patch Changes

- 947a844: Fixed a bug where baseURL was not included when adding a route.

## 0.7.16

### Patch Changes

- Updated dependencies [005fba9]
  - @scalar/types@0.2.16

## 0.7.15

### Patch Changes

- Updated dependencies [abe3842]
  - @scalar/types@0.2.15

## 0.7.14

### Patch Changes

- Updated dependencies [792c937]
  - @scalar/types@0.2.14

## 0.7.13

### Patch Changes

- Updated dependencies [50032be]
  - @scalar/types@0.2.13

## 0.7.12

### Patch Changes

- Updated dependencies [6a88108]
  - @scalar/types@0.2.12

## 0.7.11

### Patch Changes

- 7031d9c: fix(api-reference): reference theme and style fixes
- Updated dependencies [ccf875a]
- Updated dependencies [94d6d0c]
  - @scalar/types@0.2.11

## 0.7.10

### Patch Changes

- Updated dependencies [fb62e1b]
  - @scalar/types@0.2.10

## 0.7.9

### Patch Changes

- Updated dependencies [591562f]
  - @scalar/types@0.2.9

## 0.7.8

### Patch Changes

- Updated dependencies [c10e191]
  - @scalar/types@0.2.8

## 0.7.7

### Patch Changes

- Updated dependencies [ad2e3e6]
  - @scalar/types@0.2.7

## 0.7.6

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/types@0.2.6

## 0.7.5

### Patch Changes

- @scalar/types@0.2.5

## 0.7.4

### Patch Changes

- Updated dependencies [1468280]
  - @scalar/types@0.2.4

## 0.7.3

### Patch Changes

- Updated dependencies [221e35f]
  - @scalar/types@0.2.3

## 0.7.2

### Patch Changes

- @scalar/types@0.2.2

## 0.7.1

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/types@0.2.1

## 0.7.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- Updated dependencies [483ca93]
  - @scalar/types@0.2.0

## 0.6.7

### Patch Changes

- Updated dependencies [be8a6ec]
  - @scalar/types@0.1.16

## 0.6.6

### Patch Changes

- Updated dependencies [f711ab5]
- Updated dependencies [0222ad4]
- Updated dependencies [cb9428c]
- Updated dependencies [67aa0f4]
  - @scalar/types@0.1.15

## 0.6.5

### Patch Changes

- Updated dependencies [8c7bad8]
  - @scalar/types@0.1.14

## 0.6.4

### Patch Changes

- Updated dependencies [e8457cb]
  - @scalar/types@0.1.13

## 0.6.3

### Patch Changes

- Updated dependencies [62c4ce3]
  - @scalar/types@0.1.12

## 0.6.2

### Patch Changes

- Updated dependencies [eb4854d]
  - @scalar/types@0.1.11

## 0.6.1

### Patch Changes

- @scalar/types@0.1.10

## 0.6.0

### Minor Changes

- 17e7d02: fix: moved docusaurus to pull from CDN + html api

### Patch Changes

- Updated dependencies [17e7d02]
  - @scalar/types@0.1.9

## 0.5.23

### Patch Changes

- @scalar/api-reference-react@0.6.20

## 0.5.22

### Patch Changes

- @scalar/api-reference-react@0.6.19

## 0.5.21

### Patch Changes

- @scalar/api-reference-react@0.6.18

## 0.5.20

### Patch Changes

- Updated dependencies [feaa314]
  - @scalar/types@0.1.8
  - @scalar/api-reference-react@0.6.17

## 0.5.19

### Patch Changes

- @scalar/api-reference-react@0.6.16

## 0.5.18

### Patch Changes

- Updated dependencies [9def02e]
- Updated dependencies [3745d77]
  - @scalar/types@0.1.7
  - @scalar/api-reference-react@0.6.15

## 0.5.17

### Patch Changes

- @scalar/api-reference-react@0.6.14

## 0.5.16

### Patch Changes

- @scalar/api-reference-react@0.6.13

## 0.5.15

### Patch Changes

- @scalar/api-reference-react@0.6.12

## 0.5.14

### Patch Changes

- @scalar/api-reference-react@0.6.11

## 0.5.13

### Patch Changes

- @scalar/api-reference-react@0.6.10

## 0.5.12

### Patch Changes

- Updated dependencies [3783345]
  - @scalar/types@0.1.6
  - @scalar/api-reference-react@0.6.9

## 0.5.11

### Patch Changes

- Updated dependencies [e09dab3]
- Updated dependencies [04e27a1]
  - @scalar/types@0.1.5
  - @scalar/api-reference-react@0.6.8

## 0.5.10

### Patch Changes

- @scalar/api-reference-react@0.6.7

## 0.5.9

### Patch Changes

- Updated dependencies [8efedf3]
- Updated dependencies [82a4ba8]
- Updated dependencies [57feba6]
  - @scalar/types@0.1.4
  - @scalar/api-reference-react@0.6.6

## 0.5.8

### Patch Changes

- Updated dependencies [543a16c]
- Updated dependencies [57e96a0]
  - @scalar/types@0.1.3
  - @scalar/api-reference-react@0.6.5

## 0.5.7

### Patch Changes

- @scalar/api-reference-react@0.6.4

## 0.5.6

### Patch Changes

- Updated dependencies [7a8965c]
- Updated dependencies [0f13162]
- Updated dependencies [49dffff]
  - @scalar/types@0.1.2
  - @scalar/api-reference-react@0.6.3

## 0.5.5

### Patch Changes

- Updated dependencies [0fb83f2]
  - @scalar/api-reference-react@0.6.2

## 0.5.4

### Patch Changes

- @scalar/api-reference-react@0.6.1

## 0.5.3

### Patch Changes

- Updated dependencies [39c0f47]
- Updated dependencies [39c0f47]
  - @scalar/api-reference-react@0.6.0
  - @scalar/types@0.1.1

## 0.5.2

### Patch Changes

- cef8100: fix: PNGs line ending broke
- 632978d: fix(themes): hide summary caret in reset
  - @scalar/api-reference-react@0.5.2

## 0.5.1

### Patch Changes

- @scalar/api-reference-react@0.5.1

## 0.5.0

### Minor Changes

- 5f9a8a2: feat!: remove the spec prefix, make content and url top-level attributes

### Patch Changes

- Updated dependencies [5f9a8a2]
  - @scalar/api-reference-react@0.5.0
  - @scalar/types@0.1.0

## 0.4.212

### Patch Changes

- @scalar/api-reference-react@0.4.43

## 0.4.211

### Patch Changes

- @scalar/api-reference-react@0.4.42

## 0.4.210

### Patch Changes

- @scalar/api-reference-react@0.4.41

## 0.4.209

### Patch Changes

- @scalar/api-reference-react@0.4.40

## 0.4.208

### Patch Changes

- @scalar/api-reference-react@0.4.39

## 0.4.207

### Patch Changes

- @scalar/api-reference-react@0.4.38

## 0.4.206

### Patch Changes

- @scalar/api-reference-react@0.4.37

## 0.4.205

### Patch Changes

- @scalar/api-reference-react@0.4.36

## 0.4.204

### Patch Changes

- @scalar/api-reference-react@0.4.35

## 0.4.203

### Patch Changes

- @scalar/api-reference-react@0.4.34

## 0.4.202

### Patch Changes

- @scalar/api-reference-react@0.4.33

## 0.4.201

### Patch Changes

- c10bbf5: chore: code style
- Updated dependencies [ed5dd8c]
- Updated dependencies [c10bbf5]
  - @scalar/api-reference-react@0.4.32

## 0.4.200

### Patch Changes

- @scalar/api-reference-react@0.4.31

## 0.4.199

### Patch Changes

- e350f23: chore: code style
- Updated dependencies [e350f23]
  - @scalar/api-reference-react@0.4.30

## 0.4.198

### Patch Changes

- @scalar/api-reference-react@0.4.29

## 0.4.197

### Patch Changes

- fa6afe8: chore: code formatting
- 1223c1f: chore: code style
- Updated dependencies [fa6afe8]
  - @scalar/api-reference-react@0.4.28

## 0.4.196

### Patch Changes

- Updated dependencies [fac2800]
  - @scalar/api-reference-react@0.4.27

## 0.4.195

### Patch Changes

- @scalar/api-reference-react@0.4.26

## 0.4.194

### Patch Changes

- @scalar/api-reference-react@0.4.25

## 0.4.193

### Patch Changes

- @scalar/api-reference-react@0.4.24

## 0.4.192

### Patch Changes

- @scalar/api-reference-react@0.4.23

## 0.4.191

### Patch Changes

- @scalar/api-reference-react@0.4.22

## 0.4.190

### Patch Changes

- @scalar/api-reference-react@0.4.21

## 0.4.189

### Patch Changes

- @scalar/api-reference-react@0.4.20

## 0.4.188

### Patch Changes

- @scalar/api-reference-react@0.4.19

## 0.4.187

### Patch Changes

- @scalar/api-reference-react@0.4.18

## 0.4.186

### Patch Changes

- @scalar/api-reference-react@0.4.17

## 0.4.185

### Patch Changes

- 0261b6f: chore: move to new integrations/ folder
  - @scalar/api-reference-react@0.4.16

## 0.4.184

### Patch Changes

- @scalar/api-reference-react@0.4.15

## 0.4.183

### Patch Changes

- @scalar/api-reference-react@0.4.14

## 0.4.182

### Patch Changes

- @scalar/api-reference-react@0.4.13

## 0.4.181

### Patch Changes

- @scalar/api-reference-react@0.4.12

## 0.4.180

### Patch Changes

- @scalar/api-reference-react@0.4.11

## 0.4.179

### Patch Changes

- @scalar/api-reference-react@0.4.10

## 0.4.178

### Patch Changes

- @scalar/api-reference-react@0.4.9

## 0.4.177

### Patch Changes

- @scalar/api-reference-react@0.4.8

## 0.4.176

### Patch Changes

- @scalar/api-reference-react@0.4.7

## 0.4.175

### Patch Changes

- @scalar/api-reference-react@0.4.6

## 0.4.174

### Patch Changes

- @scalar/api-reference-react@0.4.5

## 0.4.173

### Patch Changes

- @scalar/api-reference-react@0.4.4

## 0.4.172

### Patch Changes

- @scalar/api-reference-react@0.4.3

## 0.4.171

### Patch Changes

- @scalar/api-reference-react@0.4.2

## 0.4.170

### Patch Changes

- @scalar/api-reference-react@0.4.1

## 0.4.169

### Patch Changes

- 90529fc: chore: upgrade to react 19
- Updated dependencies [63350ce]
- Updated dependencies [90529fc]
  - @scalar/api-reference-react@0.4.0

## 0.4.168

### Patch Changes

- Updated dependencies [0dfab46]
  - @scalar/api-reference-react@0.3.166

## 0.4.167

### Patch Changes

- @scalar/api-reference-react@0.3.165

## 0.4.166

### Patch Changes

- @scalar/api-reference-react@0.3.164

## 0.4.165

### Patch Changes

- @scalar/api-reference-react@0.3.163

## 0.4.164

### Patch Changes

- @scalar/api-reference-react@0.3.162

## 0.4.163

### Patch Changes

- @scalar/api-reference-react@0.3.161

## 0.4.162

### Patch Changes

- @scalar/api-reference-react@0.3.160

## 0.4.161

### Patch Changes

- @scalar/api-reference-react@0.3.159

## 0.4.160

### Patch Changes

- @scalar/api-reference-react@0.3.158

## 0.4.159

### Patch Changes

- @scalar/api-reference-react@0.3.157

## 0.4.158

### Patch Changes

- @scalar/api-reference-react@0.3.156

## 0.4.157

### Patch Changes

- @scalar/api-reference-react@0.3.155

## 0.4.156

### Patch Changes

- @scalar/api-reference-react@0.3.154

## 0.4.155

### Patch Changes

- @scalar/api-reference-react@0.3.153

## 0.4.154

### Patch Changes

- @scalar/api-reference-react@0.3.152

## 0.4.153

### Patch Changes

- @scalar/api-reference-react@0.3.151

## 0.4.152

### Patch Changes

- @scalar/api-reference-react@0.3.150

## 0.4.151

### Patch Changes

- e199e9b: feat: updates chevron down icon
  - @scalar/api-reference-react@0.3.149

## 0.4.150

### Patch Changes

- @scalar/api-reference-react@0.3.148

## 0.4.149

### Patch Changes

- @scalar/api-reference-react@0.3.147

## 0.4.148

### Patch Changes

- @scalar/api-reference-react@0.3.146

## 0.4.147

### Patch Changes

- @scalar/api-reference-react@0.3.145

## 0.4.146

### Patch Changes

- @scalar/api-reference-react@0.3.144

## 0.4.145

### Patch Changes

- @scalar/api-reference-react@0.3.143

## 0.4.144

### Patch Changes

- @scalar/api-reference-react@0.3.142

## 0.4.143

### Patch Changes

- 526e800: chore(docusaurus): update docusaurus version
  - @scalar/api-reference-react@0.3.141

## 0.4.142

### Patch Changes

- @scalar/api-reference-react@0.3.140

## 0.4.141

### Patch Changes

- @scalar/api-reference-react@0.3.139

## 0.4.140

### Patch Changes

- @scalar/api-reference-react@0.3.138

## 0.4.139

### Patch Changes

- @scalar/api-reference-react@0.3.137

## 0.4.138

### Patch Changes

- Updated dependencies [a40999d]
  - @scalar/api-reference-react@0.3.136

## 0.4.137

### Patch Changes

- @scalar/api-reference-react@0.3.135

## 0.4.136

### Patch Changes

- @scalar/api-reference-react@0.3.134

## 0.4.135

### Patch Changes

- @scalar/api-reference-react@0.3.133

## 0.4.134

### Patch Changes

- @scalar/api-reference-react@0.3.132

## 0.4.133

### Patch Changes

- @scalar/api-reference-react@0.3.131

## 0.4.132

### Patch Changes

- @scalar/api-reference-react@0.3.130

## 0.4.131

### Patch Changes

- Updated dependencies [0e19781]
  - @scalar/api-reference-react@0.3.129

## 0.4.130

### Patch Changes

- @scalar/api-reference-react@0.3.128

## 0.4.129

### Patch Changes

- @scalar/api-reference-react@0.3.127

## 0.4.128

### Patch Changes

- @scalar/api-reference-react@0.3.126

## 0.4.127

### Patch Changes

- @scalar/api-reference-react@0.3.125

## 0.4.126

### Patch Changes

- @scalar/api-reference-react@0.3.124

## 0.4.125

### Patch Changes

- @scalar/api-reference-react@0.3.123

## 0.4.124

### Patch Changes

- @scalar/api-reference-react@0.3.122

## 0.4.123

### Patch Changes

- @scalar/api-reference-react@0.3.121

## 0.4.122

### Patch Changes

- @scalar/api-reference-react@0.3.120

## 0.4.121

### Patch Changes

- @scalar/api-reference-react@0.3.119

## 0.4.120

### Patch Changes

- @scalar/api-reference-react@0.3.118

## 0.4.119

### Patch Changes

- @scalar/api-reference-react@0.3.117

## 0.4.118

### Patch Changes

- @scalar/api-reference-react@0.3.116

## 0.4.117

### Patch Changes

- @scalar/api-reference-react@0.3.115

## 0.4.116

### Patch Changes

- dbbe38f: feat: add framework identifier for debugging purposes
- Updated dependencies [dbbe38f]
  - @scalar/api-reference-react@0.3.114

## 0.4.115

### Patch Changes

- Updated dependencies [0c34a18]
  - @scalar/api-reference-react@0.3.113

## 0.4.114

### Patch Changes

- @scalar/api-reference-react@0.3.112

## 0.4.113

### Patch Changes

- @scalar/api-reference-react@0.3.111

## 0.4.112

### Patch Changes

- @scalar/api-reference-react@0.3.110

## 0.4.111

### Patch Changes

- @scalar/api-reference-react@0.3.109

## 0.4.110

### Patch Changes

- @scalar/api-reference-react@0.3.108

## 0.4.109

### Patch Changes

- @scalar/api-reference-react@0.3.107

## 0.4.108

### Patch Changes

- @scalar/api-reference-react@0.3.106

## 0.4.107

### Patch Changes

- @scalar/api-reference-react@0.3.105

## 0.4.106

### Patch Changes

- @scalar/api-reference-react@0.3.104

## 0.4.105

### Patch Changes

- @scalar/api-reference-react@0.3.103

## 0.4.104

### Patch Changes

- @scalar/api-reference-react@0.3.102

## 0.4.103

### Patch Changes

- @scalar/api-reference-react@0.3.101

## 0.4.102

### Patch Changes

- @scalar/api-reference-react@0.3.100

## 0.4.101

### Patch Changes

- @scalar/api-reference-react@0.3.99

## 0.4.100

### Patch Changes

- @scalar/api-reference-react@0.3.98

## 0.4.99

### Patch Changes

- @scalar/api-reference-react@0.3.97

## 0.4.98

### Patch Changes

- @scalar/api-reference-react@0.3.96

## 0.4.97

### Patch Changes

- @scalar/api-reference-react@0.3.95

## 0.4.96

### Patch Changes

- @scalar/api-reference-react@0.3.94

## 0.4.95

### Patch Changes

- @scalar/api-reference-react@0.3.93

## 0.4.94

### Patch Changes

- @scalar/api-reference-react@0.3.92

## 0.4.93

### Patch Changes

- @scalar/api-reference-react@0.3.91

## 0.4.92

### Patch Changes

- @scalar/api-reference-react@0.3.90

## 0.4.91

### Patch Changes

- @scalar/api-reference-react@0.3.89

## 0.4.90

### Patch Changes

- @scalar/api-reference-react@0.3.88

## 0.4.89

### Patch Changes

- @scalar/api-reference-react@0.3.87

## 0.4.88

### Patch Changes

- 50eb168: fix(docusaurus): improve docusaurus memory issues
  - @scalar/api-reference-react@0.3.86

## 0.4.87

### Patch Changes

- @scalar/api-reference-react@0.3.85

## 0.4.86

### Patch Changes

- @scalar/api-reference-react@0.3.84

## 0.4.85

### Patch Changes

- @scalar/api-reference-react@0.3.83

## 0.4.84

### Patch Changes

- @scalar/api-reference-react@0.3.82

## 0.4.83

### Patch Changes

- @scalar/api-reference-react@0.3.81

## 0.4.82

### Patch Changes

- @scalar/api-reference-react@0.3.80

## 0.4.81

### Patch Changes

- @scalar/api-reference-react@0.3.79

## 0.4.80

### Patch Changes

- @scalar/api-reference-react@0.3.78

## 0.4.79

### Patch Changes

- @scalar/api-reference-react@0.3.77

## 0.4.78

### Patch Changes

- @scalar/api-reference-react@0.3.76

## 0.4.77

### Patch Changes

- @scalar/api-reference-react@0.3.75

## 0.4.76

### Patch Changes

- @scalar/api-reference-react@0.3.74

## 0.4.75

### Patch Changes

- @scalar/api-reference-react@0.3.73

## 0.4.74

### Patch Changes

- @scalar/api-reference-react@0.3.72

## 0.4.73

### Patch Changes

- 58e5912: fix: markdown fixes and intro card polish
  - @scalar/api-reference-react@0.3.71

## 0.4.72

### Patch Changes

- @scalar/api-reference-react@0.3.70

## 0.4.71

### Patch Changes

- @scalar/api-reference-react@0.3.69

## 0.4.70

### Patch Changes

- 1088ede: Added option to remove spec link from navigation bar
  - @scalar/api-reference-react@0.3.68

## 0.4.69

### Patch Changes

- @scalar/api-reference-react@0.3.67

## 0.4.68

### Patch Changes

- @scalar/api-reference-react@0.3.66

## 0.4.67

### Patch Changes

- @scalar/api-reference-react@0.3.65

## 0.4.66

### Patch Changes

- @scalar/api-reference-react@0.3.64

## 0.4.65

### Patch Changes

- @scalar/api-reference-react@0.3.63

## 0.4.64

### Patch Changes

- @scalar/api-reference-react@0.3.62

## 0.4.63

### Patch Changes

- @scalar/api-reference-react@0.3.61

## 0.4.62

### Patch Changes

- @scalar/api-reference-react@0.3.60

## 0.4.61

### Patch Changes

- @scalar/api-reference-react@0.3.59

## 0.4.60

### Patch Changes

- @scalar/api-reference-react@0.3.58

## 0.4.59

### Patch Changes

- @scalar/api-reference-react@0.3.57

## 0.4.58

### Patch Changes

- @scalar/api-reference-react@0.3.56

## 0.4.57

### Patch Changes

- @scalar/api-reference-react@0.3.55

## 0.4.56

### Patch Changes

- @scalar/api-reference-react@0.3.54

## 0.4.55

### Patch Changes

- @scalar/api-reference-react@0.3.53

## 0.4.54

### Patch Changes

- @scalar/api-reference-react@0.3.52

## 0.4.53

### Patch Changes

- @scalar/api-reference-react@0.3.51

## 0.4.52

### Patch Changes

- @scalar/api-reference-react@0.3.50

## 0.4.51

### Patch Changes

- 401446c: fix: docusaurus missing variables + icon uniformity
- 1ba3b29: fix(docusaurus): build docusaurus theme css with postcss
  - @scalar/api-reference-react@0.3.49

## 0.4.50

### Patch Changes

- Updated dependencies [2a335dd]
  - @scalar/api-reference-react@0.3.48

## 0.4.49

### Patch Changes

- 8e593ae: chore: make react and next a peer dependency
- Updated dependencies [8e593ae]
  - @scalar/api-reference-react@0.3.47

## 0.4.48

### Patch Changes

- @scalar/api-reference-react@0.3.46

## 0.4.47

### Patch Changes

- @scalar/api-reference-react@0.3.45

## 0.4.46

### Patch Changes

- @scalar/api-reference-react@0.3.44

## 0.4.45

### Patch Changes

- @scalar/api-reference-react@0.3.43

## 0.4.44

### Patch Changes

- @scalar/api-reference-react@0.3.42

## 0.4.43

### Patch Changes

- @scalar/api-reference-react@0.3.41

## 0.4.42

### Patch Changes

- @scalar/api-reference-react@0.3.40

## 0.4.41

### Patch Changes

- fb06bf4: fix: scope docusaurus theme styles
  - @scalar/api-reference-react@0.3.39

## 0.4.40

### Patch Changes

- @scalar/api-reference-react@0.3.38

## 0.4.39

### Patch Changes

- @scalar/api-reference-react@0.3.37

## 0.4.38

### Patch Changes

- @scalar/api-reference-react@0.3.36

## 0.4.37

### Patch Changes

- c2362ee: fix: don't constrain markdown image height
  - @scalar/api-reference-react@0.3.35

## 0.4.36

### Patch Changes

- @scalar/api-reference-react@0.3.34

## 0.4.35

### Patch Changes

- @scalar/api-reference-react@0.3.33

## 0.4.34

### Patch Changes

- @scalar/api-reference-react@0.3.32

## 0.4.33

### Patch Changes

- @scalar/api-reference-react@0.3.31

## 0.4.32

### Patch Changes

- @scalar/api-reference-react@0.3.30

## 0.4.31

### Patch Changes

- @scalar/api-reference-react@0.3.29

## 0.4.30

### Patch Changes

- @scalar/api-reference-react@0.3.28

## 0.4.29

### Patch Changes

- @scalar/api-reference-react@0.3.27

## 0.4.28

### Patch Changes

- @scalar/api-reference-react@0.3.26

## 0.4.27

### Patch Changes

- @scalar/api-reference-react@0.3.25

## 0.4.26

### Patch Changes

- @scalar/api-reference-react@0.3.24

## 0.4.25

### Patch Changes

- @scalar/api-reference-react@0.3.23

## 0.4.24

### Patch Changes

- @scalar/api-reference-react@0.3.22

## 0.4.23

### Patch Changes

- @scalar/api-reference-react@0.3.21

## 0.4.22

### Patch Changes

- @scalar/api-reference-react@0.3.20

## 0.4.21

### Patch Changes

- @scalar/api-reference-react@0.3.19

## 0.4.20

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5
- Updated dependencies [94e68ab]
  - @scalar/api-reference-react@0.3.18

## 0.4.19

### Patch Changes

- @scalar/api-reference-react@0.3.17

## 0.4.18

### Patch Changes

- @scalar/api-reference-react@0.3.16

## 0.4.17

### Patch Changes

- @scalar/api-reference-react@0.3.15

## 0.4.16

### Patch Changes

- 5812c2f: feat: allow custom headers
- b11d4a9: feat: add support for relative URLs
  - @scalar/api-reference-react@0.3.14

## 0.4.15

### Patch Changes

- 40d7c3d: fix: remove layers in docusaurus and fix precedence issue
  - @scalar/api-reference-react@0.3.13

## 0.4.14

### Patch Changes

- @scalar/api-reference-react@0.3.12

## 0.4.13

### Patch Changes

- @scalar/api-reference-react@0.3.11

## 0.4.12

### Patch Changes

- @scalar/api-reference-react@0.3.10

## 0.4.11

### Patch Changes

- b351b08: fix: dont parse json from fetch just as text
- a7ab350: fix: remove use effect from docusaurus

## 0.4.10

### Patch Changes

- 738975e: fix: support commonjs docusaurus builds

## 0.4.9

### Patch Changes

- @scalar/api-reference-react@0.3.9

## 0.4.8

### Patch Changes

- @scalar/api-reference-react@0.3.8

## 0.4.7

### Patch Changes

- @scalar/api-reference-react@0.3.7

## 0.4.6

### Patch Changes

- @scalar/api-reference-react@0.3.6

## 0.4.5

### Patch Changes

- @scalar/api-reference-react@0.3.5

## 0.4.4

### Patch Changes

- a2cb3c3: Migrate away from unintended peer dependencies
- Updated dependencies [a2cb3c3]
  - @scalar/api-reference-react@0.3.4

## 0.4.3

### Patch Changes

- @scalar/api-reference-react@0.3.3

## 0.4.2

### Patch Changes

- @scalar/api-reference-react@0.3.2

## 0.4.1

### Patch Changes

- e0fc110: chore: patch bump all package
- Updated dependencies [e0fc110]
  - @scalar/api-reference-react@0.3.1

## 0.4.0

### Minor Changes

- 7f8ef74: chore: remove aliasing

### Patch Changes

- 8494349: Migrate to highlightjs based syntax highlighting
- 6fbb57e: feat: release all the packages
- Updated dependencies [7f8ef74]
- Updated dependencies [8494349]
- Updated dependencies [6fbb57e]
  - @scalar/api-reference-react@0.3.0

## 0.3.5

### Patch Changes

- @scalar/api-reference-react@0.2.5

## 0.3.4

### Patch Changes

- @scalar/api-reference-react@0.2.4

## 0.3.3

### Patch Changes

- @scalar/api-reference-react@0.2.3

## 0.3.2

### Patch Changes

- @scalar/api-reference-react@0.2.2

## 0.3.1

### Patch Changes

- @scalar/api-reference-react@0.2.1

## 0.3.0

### Minor Changes

- 7d3bc16: feat: css files must be explicitly imported, check the docs

### Patch Changes

- Updated dependencies [7d3bc16]
  - @scalar/api-reference-react@0.2.0

## 0.2.56

### Patch Changes

- @scalar/api-reference-react@0.1.98

## 0.2.55

### Patch Changes

- @scalar/api-reference-react@0.1.97

## 0.2.54

### Patch Changes

- @scalar/api-reference-react@0.1.96

## 0.2.53

### Patch Changes

- 5a9c298: fix: apply docusaurus theme to body
  - @scalar/api-reference-react@0.1.95

## 0.2.52

### Patch Changes

- Updated dependencies [30953fa]
  - @scalar/api-reference-react@0.1.94

## 0.2.51

### Patch Changes

- @scalar/api-reference-react@0.1.93

## 0.2.50

### Patch Changes

- @scalar/api-reference-react@0.1.92

## 0.2.49

### Patch Changes

- @scalar/api-reference-react@0.1.91

## 0.2.48

### Patch Changes

- @scalar/api-reference-react@0.1.90

## 0.2.47

### Patch Changes

- 059598c: fix: docusaurus preffered color scheme bug
  - @scalar/api-reference-react@0.1.89

## 0.2.46

### Patch Changes

- 067e767: fix: remove ifm colour system from sidebar header
  - @scalar/api-reference-react@0.1.88

## 0.2.45

### Patch Changes

- @scalar/api-reference-react@0.1.87

## 0.2.44

### Patch Changes

- @scalar/api-reference-react@0.1.86

## 0.2.43

### Patch Changes

- @scalar/api-reference-react@0.1.85

## 0.2.42

### Patch Changes

- @scalar/api-reference-react@0.1.84

## 0.2.41

### Patch Changes

- @scalar/api-reference-react@0.1.83

## 0.2.40

### Patch Changes

- @scalar/api-reference-react@0.1.82

## 0.2.39

### Patch Changes

- @scalar/api-reference-react@0.1.81

## 0.2.38

### Patch Changes

- @scalar/api-reference-react@0.1.80

## 0.2.37

### Patch Changes

- @scalar/api-reference-react@0.1.79

## 0.2.36

### Patch Changes

- 79e3caa: chore: replace petstore example with galaxy example
  - @scalar/api-reference-react@0.1.78

## 0.2.35

### Patch Changes

- @scalar/api-reference-react@0.1.77

## 0.2.34

### Patch Changes

- @scalar/api-reference-react@0.1.76

## 0.2.33

### Patch Changes

- @scalar/api-reference-react@0.1.75

## 0.2.32

### Patch Changes

- @scalar/api-reference-react@0.1.74

## 0.2.31

### Patch Changes

- @scalar/api-reference-react@0.1.73

## 0.2.30

### Patch Changes

- @scalar/api-reference-react@0.1.72

## 0.2.29

### Patch Changes

- @scalar/api-reference-react@0.1.71

## 0.2.28

### Patch Changes

- @scalar/api-reference-react@0.1.70

## 0.2.27

### Patch Changes

- @scalar/api-reference-react@0.1.69

## 0.2.26

### Patch Changes

- @scalar/api-reference-react@0.1.68

## 0.2.25

### Patch Changes

- @scalar/api-reference-react@0.1.67

## 0.2.24

### Patch Changes

- 45dc04b: fix: can’t release packages
- Updated dependencies [45dc04b]
  - @scalar/api-reference-react@0.1.66

## 0.2.23

### Patch Changes

- 05e2e27: chore: add provenance statement
- Updated dependencies [05e2e27]
  - @scalar/api-reference-react@0.1.65

## 0.2.22

### Patch Changes

- @scalar/api-reference-react@0.1.64

## 0.2.21

### Patch Changes

- 07211ad: chore: added new lint rule for type importing for better perf
  - @scalar/api-reference-react@0.1.63

## 0.2.20

### Patch Changes

- @scalar/api-reference-react@0.1.62

## 0.2.19

### Patch Changes

- @scalar/api-reference-react@0.1.61

## 0.2.18

### Patch Changes

- @scalar/api-reference-react@0.1.60

## 0.2.17

### Patch Changes

- @scalar/api-reference-react@0.1.59

## 0.2.16

### Patch Changes

- @scalar/api-reference-react@0.1.58

## 0.2.15

### Patch Changes

- @scalar/api-reference-react@0.1.57

## 0.2.14

### Patch Changes

- @scalar/api-reference-react@0.1.56

## 0.2.13

### Patch Changes

- @scalar/api-reference-react@0.1.55

## 0.2.12

### Patch Changes

- @scalar/api-reference-react@0.1.54

## 0.2.11

### Patch Changes

- @scalar/api-reference-react@0.1.53

## 0.2.10

### Patch Changes

- @scalar/api-reference-react@0.1.52

## 0.2.9

### Patch Changes

- @scalar/api-reference-react@0.1.51

## 0.2.8

### Patch Changes

- @scalar/api-reference-react@0.1.50

## 0.2.7

### Patch Changes

- @scalar/api-reference-react@0.1.49

## 0.2.6

### Patch Changes

- @scalar/api-reference-react@0.1.48

## 0.2.5

### Patch Changes

- @scalar/api-reference-react@0.1.47

## 0.2.4

### Patch Changes

- @scalar/api-reference-react@0.1.46

## 0.2.3

### Patch Changes

- @scalar/api-reference-react@0.1.45

## 0.2.2

### Patch Changes

- @scalar/api-reference-react@0.1.44

## 0.2.1

### Patch Changes

- @scalar/api-reference-react@0.1.43

## 0.2.0

### Minor Changes

- 0e64a36: refactor: rename all --theme-_ variables to --scalar-_

### Patch Changes

- Updated dependencies [22f2858]
  - @scalar/api-reference-react@0.1.42

## 0.1.41

### Patch Changes

- @scalar/api-reference-react@0.1.41

## 0.1.40

### Patch Changes

- @scalar/api-reference-react@0.1.40

## 0.1.39

### Patch Changes

- @scalar/api-reference-react@0.1.39

## 0.1.38

### Patch Changes

- @scalar/api-reference-react@0.1.38

## 0.1.37

### Patch Changes

- @scalar/api-reference-react@0.1.37

## 0.1.36

### Patch Changes

- @scalar/api-reference-react@0.1.36

## 0.1.35

### Patch Changes

- @scalar/api-reference-react@0.1.35

## 0.1.34

### Patch Changes

- @scalar/api-reference-react@0.1.34

## 0.1.33

### Patch Changes

- @scalar/api-reference-react@0.1.33

## 0.1.32

### Patch Changes

- @scalar/api-reference-react@0.1.32

## 0.1.31

### Patch Changes

- @scalar/api-reference-react@0.1.31

## 0.1.30

### Patch Changes

- @scalar/api-reference-react@0.1.30

## 0.1.29

### Patch Changes

- @scalar/api-reference-react@0.1.29

## 0.1.28

### Patch Changes

- @scalar/api-reference-react@0.1.28

## 0.1.27

### Patch Changes

- @scalar/api-reference-react@0.1.27

## 0.1.26

### Patch Changes

- @scalar/api-reference-react@0.1.26

## 0.1.25

### Patch Changes

- @scalar/api-reference-react@0.1.25

## 0.1.24

### Patch Changes

- @scalar/api-reference-react@0.1.24

## 0.1.23

### Patch Changes

- @scalar/api-reference-react@0.1.23

## 0.1.22

### Patch Changes

- @scalar/api-reference-react@0.1.22

## 0.1.21

### Patch Changes

- @scalar/api-reference-react@0.1.21

## 0.1.20

### Patch Changes

- @scalar/api-reference-react@0.1.20

## 0.1.19

### Patch Changes

- @scalar/api-reference-react@0.1.19

## 0.1.18

### Patch Changes

- @scalar/api-reference-react@0.1.18

## 0.1.17

### Patch Changes

- @scalar/api-reference-react@0.1.17

## 0.1.16

### Patch Changes

- @scalar/api-reference-react@0.1.16

## 0.1.15

### Patch Changes

- @scalar/api-reference-react@0.1.15

## 0.1.14

### Patch Changes

- @scalar/api-reference-react@0.1.14

## 0.1.13

### Patch Changes

- @scalar/api-reference-react@0.1.13

## 0.1.12

### Patch Changes

- @scalar/api-reference-react@0.1.12

## 0.1.11

### Patch Changes

- @scalar/api-reference-react@0.1.11

## 0.1.10

### Patch Changes

- @scalar/api-reference-react@0.1.10

## 0.1.9

### Patch Changes

- @scalar/api-reference-react@0.1.9

## 0.1.8

### Patch Changes

- @scalar/api-reference-react@0.1.8

## 0.1.7

### Patch Changes

- @scalar/api-reference-react@0.1.7

## 0.1.6

### Patch Changes

- @scalar/api-reference-react@0.1.6

## 0.1.5

### Patch Changes

- e520363: feat: added oauth2 implicit login flow
- Updated dependencies [e520363]
  - @scalar/api-reference-react@0.1.5

## 0.1.4

### Patch Changes

- @scalar/api-reference-react@0.1.4

## 0.1.3

### Patch Changes

- 68cda2b: feat: add x-tagGroups in sidebar
  - @scalar/api-reference-react@0.1.3

## 0.1.2

### Patch Changes

- @scalar/api-reference-react@0.1.2

## 0.1.1

### Patch Changes

- @scalar/api-reference-react@0.1.1

## 0.1.0

### Minor Changes

- 7fb8273: Migrate to @scalar/openapi-parser

### Patch Changes

- Updated dependencies [7fb8273]
  - @scalar/api-reference-react@0.1.0

## 0.0.7

### Patch Changes

- cecf074: Migrate to oas utils for basic spec operations
- Updated dependencies [cecf074]
  - @scalar/api-reference-react@0.0.9

## 0.0.6

### Patch Changes

- Updated dependencies [313997c]
  - @scalar/api-reference-react@0.0.8

## 0.0.5

### Patch Changes

- 1a074fe: fix: reduce node version to 18
  - @scalar/api-reference-react@0.0.7

## 0.0.4

### Patch Changes

- 5cf4afa: style: replace resize observer with css container queries
- Updated dependencies [5cf4afa]
  - @scalar/api-reference-react@0.0.6

## 0.0.3

### Patch Changes

- b0bd55d: fix: proxy error and side menu bug
  - @scalar/api-reference-react@0.0.5

## 0.0.2

### Patch Changes

- f18b3f1: feat: added docusaurus plugin and example
- Updated dependencies [f18b3f1]
  - @scalar/api-reference-react@0.0.4
