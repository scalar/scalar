# @scalarapi/docker-api-reference

## 0.6.42

### Bundled API Reference

- @scalar/api-reference@1.90.0

No changes in this release.

## 0.6.41

### Bundled API Reference

- @scalar/api-reference@1.89.0

No changes in this release.

## 0.6.40

### Bundled API Reference

- @scalar/api-reference@1.88.2

No changes in this release.

## 0.6.39

### Bundled API Reference

- @scalar/api-reference@1.88.1

### Patch Changes

- [#11534](https://github.com/scalar/scalar/pull/11534): Declare the API Reference page language from its configured locale so assistive technology can use it from the initial HTML. Default to English when no usable language is configured.

## 0.6.38

### Bundled API Reference

- @scalar/api-reference@1.88.0

No changes in this release.

## 0.6.37

### Bundled API Reference

- @scalar/api-reference@1.87.1

No changes in this release.

## 0.6.36

### Bundled API Reference

- @scalar/api-reference@1.87.0

No changes in this release.

## 0.6.35

### Bundled API Reference

- @scalar/api-reference@1.86.2

No changes in this release.

## 0.6.34

### Bundled API Reference

- @scalar/api-reference@1.86.1

No changes in this release.

## 0.6.33

### Bundled API Reference

- @scalar/api-reference@1.86.0

No changes in this release.

## 0.6.32

### Bundled API Reference

- @scalar/api-reference@1.85.0

No changes in this release.

## 0.6.31

### Bundled API Reference

- @scalar/api-reference@1.84.0

No changes in this release.

## 0.6.30

### Bundled API Reference

- @scalar/api-reference@1.83.0

No changes in this release.

## 0.6.29

### Bundled API Reference

- @scalar/api-reference@1.82.1

No changes in this release.

## 0.6.28

### Bundled API Reference

- @scalar/api-reference@1.82.0

No changes in this release.

## 0.6.27

### Bundled API Reference

- @scalar/api-reference@1.81.0

No changes in this release.

## 0.6.26

### Bundled API Reference

- @scalar/api-reference@1.80.0

No changes in this release.

## 0.6.25

### Bundled API Reference

- @scalar/api-reference@1.79.0

No changes in this release.

## 0.6.24

### Bundled API Reference

- @scalar/api-reference@1.78.1

No changes in this release.

## 0.6.23

### Bundled API Reference

- @scalar/api-reference@1.78.0

## 0.6.22

### Bundled API Reference

- @scalar/api-reference@1.77.0

## 0.6.21

### Bundled API Reference

- @scalar/api-reference@1.76.4

## 0.6.20

### Bundled API Reference

- @scalar/api-reference@1.76.3

## 0.6.19

### Bundled API Reference

- @scalar/api-reference@1.76.2

## 0.6.18

### Bundled API Reference

- @scalar/api-reference@1.76.1

## 0.6.17

### Bundled API Reference

- @scalar/api-reference@1.76.0

## 0.6.16

### Bundled API Reference

- @scalar/api-reference@1.75.1

## 0.6.15

### Bundled API Reference

- @scalar/api-reference@1.75.0

## 0.6.14

### Bundled API Reference

- @scalar/api-reference@1.74.0

## 0.6.13

### Bundled API Reference

- @scalar/api-reference@1.73.1

## 0.6.12

### Bundled API Reference

- @scalar/api-reference@1.73.0

## 0.6.11

### Bundled API Reference

- @scalar/api-reference@1.72.4

## 0.6.10

### Bundled API Reference

- @scalar/api-reference@1.72.3

## 0.6.9

### Bundled API Reference

- @scalar/api-reference@1.72.2

## 0.6.8

### Bundled API Reference

- @scalar/api-reference@1.72.1

## 0.6.7

### Bundled API Reference

- @scalar/api-reference@1.72.0

## 0.6.6

### Bundled API Reference

- @scalar/api-reference@1.71.0

## 0.6.5

### Bundled API Reference

- @scalar/api-reference@1.70.0

## 0.6.4

### Bundled API Reference

- @scalar/api-reference@1.69.2

## 0.6.3

### Bundled API Reference

- @scalar/api-reference@1.69.1

## 0.6.2

## 0.6.1

## 0.6.0

### Minor Changes

- [#9663](https://github.com/scalar/scalar/pull/9663): fix: detect and serve mounted AsyncAPI documents

  The document scanner only recognized OpenAPI/Swagger files, so AsyncAPI documents mounted into `/docs` were silently skipped. AsyncAPI files (`.json`/`.yaml`/`.yml` with an `asyncapi` version field) are now detected and included in the generated configuration.

  The scanner also produces deterministic output: documents are now scanned in sorted order, so the default document no longer depends on the filesystem's directory order, and filenames containing special characters (quotes, backslashes, tabs) are escaped correctly so the generated configuration stays valid JSON.

## 0.5.65

## 0.5.64

## 0.5.63

## 0.5.62

## 0.5.61

## 0.5.60

## 0.5.59

## 0.5.58

## 0.5.57

## 0.5.56

## 0.5.55

## 0.5.54

## 0.5.53

## 0.5.52

## 0.5.51

## 0.5.50

## 0.5.49

## 0.5.48

## 0.5.47

## 0.5.46

## 0.5.45

## 0.5.44

## 0.5.43

## 0.5.42

## 0.5.41

## 0.5.40

## 0.5.39

### Patch Changes

- [#9257](https://github.com/scalar/scalar/pull/9257): feat(docker): add `BASE_PATH` environment variable so the Docker image can be hosted under a subpath (for example, `/docs`). When set, the container prefixes the client-side `configuration.json` fetch URL and the generated `openapi/*` document URLs so they resolve correctly behind a reverse proxy or ingress that exposes Scalar under a non-root path.

## 0.5.38

## 0.5.37

## 0.5.36

## 0.5.35

## 0.5.34

## 0.5.33

## 0.5.32

## 0.5.31

## 0.5.30

## 0.5.29

## 0.5.28

## 0.5.27

## 0.5.26

## 0.5.25

## 0.5.24

## 0.5.23

## 0.5.22

## 0.5.21

## 0.5.20

## 0.5.19

## 0.5.18

## 0.5.17

## 0.5.16

## 0.5.15

## 0.5.14

## 0.5.13

## 0.5.12

## 0.5.11

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.5.10

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.49.0**
  - [#8443](https://github.com/scalar/scalar/pull/8443): fix hash-prefixed basePath routing
  - [#8467](https://github.com/scalar/scalar/pull/8467): feat(api-reference): improve Ask AI button consistency and a11y
  - [#8409](https://github.com/scalar/scalar/pull/8409): feat: lazy rendering
  - [#8442](https://github.com/scalar/scalar/pull/8442): fix object schema descriptions in parameter rendering

## 0.5.9

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.8**
  - [#8425](https://github.com/scalar/scalar/pull/8425): fix auth default OAuth scope fallback
  - [#8416](https://github.com/scalar/scalar/pull/8416): fix: direct css import breaks build in react, vitepress and others
  - [#8417](https://github.com/scalar/scalar/pull/8417): fix: document not defined in SSR environments

## 0.5.8

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.7**

## 0.5.7

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.6**
  - [#8414](https://github.com/scalar/scalar/pull/8414): fix(api-reference): limit height of example response descriptions

## 0.5.6

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.5**
  - [#8406](https://github.com/scalar/scalar/pull/8406): feat: x-order
  - [#8097](https://github.com/scalar/scalar/pull/8097): fix: lazy load compositions
  - [#8380](https://github.com/scalar/scalar/pull/8380): feat(api-reference): render `<a>` HTML tag for `documentDownloadType: direct`

## 0.5.5

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.4**

## 0.5.4

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.3**
  - [#8257](https://github.com/scalar/scalar/pull/8257): fix: display the referenced name
  - [#8253](https://github.com/scalar/scalar/pull/8253): feat(api-reference): support propertyNames enum for additionalProperties
  - [#8385](https://github.com/scalar/scalar/pull/8385): fix: relative / invalid URLs being passed to open MCP registration flow
  - [#8391](https://github.com/scalar/scalar/pull/8391): Create instant MCP in the dashboard in localhost

## 0.5.3

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.2**
  - [#8381](https://github.com/scalar/scalar/pull/8381): feat: add mcp config support
  - [#8375](https://github.com/scalar/scalar/pull/8375): feat(api-reference): export lazy bus queue helper
  - [#8370](https://github.com/scalar/scalar/pull/8370): fix: hide the authentication panel when test requests are disabled

## 0.5.2

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.1**
  - [#8288](https://github.com/scalar/scalar/pull/8288): fix: add consistent border to schema composition components
  - [#8348](https://github.com/scalar/scalar/pull/8348): fix(api-reference): bump dev tools z index for themes
  - [#8366](https://github.com/scalar/scalar/pull/8366): fix(components): clean up search components and add snapshots

## 0.5.1

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.48.0**
  - [#8266](https://github.com/scalar/scalar/pull/8266): support operation level authentication and servers

## 0.5.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.47.0**
  - [#8340](https://github.com/scalar/scalar/pull/8340): fix: delay when clicking "show more" button
  - [#8340](https://github.com/scalar/scalar/pull/8340): refactor(api-reference): update AgentScalarDrawer
  - [#8340](https://github.com/scalar/scalar/pull/8340): chore: enable perf logs only for dev environment
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.4.72

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.4**
  - [#8330](https://github.com/scalar/scalar/pull/8330): fix: use ref name only as a fallback

## 0.4.71

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.3**
  - [#8298](https://github.com/scalar/scalar/pull/8298): feat(api-reference): show explicit no-content response tabs for defined response keys
  - [#8313](https://github.com/scalar/scalar/pull/8313): chore: resolve schemas on demand

## 0.4.70

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.2**

## 0.4.69

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.1**
  - [#8294](https://github.com/scalar/scalar/pull/8294): default createAnySecurityScheme to false and fix index clamp issue

## 0.4.68

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.46.0**
  - [#8290](https://github.com/scalar/scalar/pull/8290): chore: update deps
  - [#8283](https://github.com/scalar/scalar/pull/8283): fix: scrollToLazy can not find id when the browser is busy

## 0.4.67

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.45.0**
  - [#8255](https://github.com/scalar/scalar/pull/8255): fix: correctly handle circular references when deep resolving references
  - [#8279](https://github.com/scalar/scalar/pull/8279): fix(api-references): css collision on ask ai input
  - [#8234](https://github.com/scalar/scalar/pull/8234): support operation level authentication and servers

## 0.4.66

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.27**
  - [#8274](https://github.com/scalar/scalar/pull/8274): feat(agent): add config to hide search api
  - [#8260](https://github.com/scalar/scalar/pull/8260): feat: update developer tools

## 0.4.65

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.26**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: slugs for headings with nested content
  - [#8248](https://github.com/scalar/scalar/pull/8248): chore: correctly display header in classic layout
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: always show the schema type
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: nest description headings in the sidebar
  - [#8248](https://github.com/scalar/scalar/pull/8248): feat: add option to open first tag by default

## 0.4.64

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.25**

## 0.4.63

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.24**

## 0.4.62

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.23**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

## 0.4.61

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.22**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

## 0.4.60

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.21**
  - [#8164](https://github.com/scalar/scalar/pull/8164): fix: remove duplicate examples
  - [#8186](https://github.com/scalar/scalar/pull/8186): feat(api-reference): export new helpers
  - [#8174](https://github.com/scalar/scalar/pull/8174): feat: add `createAnySecurityScheme` config option to control generic auth scheme creation

## 0.4.59

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.20**
  - [#8159](https://github.com/scalar/scalar/pull/8159): fix: do not mutate document after ingress
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

## 0.4.58

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.19**
  - [#8155](https://github.com/scalar/scalar/pull/8155): fix(api-reference): bugs with cards rendering

## 0.4.57

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.18**
  - [#8109](https://github.com/scalar/scalar/pull/8109): feat: keep the sidebar scrolled near the top
  - [#8134](https://github.com/scalar/scalar/pull/8134): fix(components): change caret position to right
  - [#8121](https://github.com/scalar/scalar/pull/8121): chore: moved client plugin types to oas-utils so they can be shared

## 0.4.56

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.17**
  - [#8094](https://github.com/scalar/scalar/pull/8094): feat: open client to the correct example name

## 0.4.55

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.16**
  - [#8081](https://github.com/scalar/scalar/pull/8081): feat(components): improve ScalarCodeBlock copy UI
  - [#8098](https://github.com/scalar/scalar/pull/8098): fix(api-reference): revert stacking context for toolbar
  - [#8086](https://github.com/scalar/scalar/pull/8086): fix(api-reference): inconsistent styles throughout api-reference

## 0.4.54

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.15**

## 0.4.53

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.14**
  - [#8025](https://github.com/scalar/scalar/pull/8025): fix: use flex-start instead of start for better browser support
  - [#8056](https://github.com/scalar/scalar/pull/8056): fix: hideModels not applying correctly

## 0.4.52

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.13**

## 0.4.51

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.12**
  - [#8035](https://github.com/scalar/scalar/pull/8035): fix: correctly resolve and validate refs

## 0.4.50

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.11**

## 0.4.49

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.10**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

## 0.4.48

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.9**

## 0.4.47

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.8**
  - [#8018](https://github.com/scalar/scalar/pull/8018): fix(agent): clickout close events

## 0.4.46

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.7**
  - [#8017](https://github.com/scalar/scalar/pull/8017): fix: remove agent tooltip

## 0.4.45

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.6**
  - [#8010](https://github.com/scalar/scalar/pull/8010): fix: use proper computed property

## 0.4.44

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.5**
  - [#8007](https://github.com/scalar/scalar/pull/8007): fix: use correct composition data for oneOf property
  - [#8006](https://github.com/scalar/scalar/pull/8006): fix(agent): safari fieldsizing fallback

## 0.4.43

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.4**
  - [#8000](https://github.com/scalar/scalar/pull/8000): fix(agent): change enabled flag to disabled
  - [#7979](https://github.com/scalar/scalar/pull/7979): fix: prevent re-rendering of already-ready items in lazy-bus queue

    Restores the readyQueue guard in addToPendingQueue to prevent items that are
    already rendered from being re-added to the pending queue. This fixes a
    performance regression introduced in #7497 where large API specs would
    experience severe slowdowns due to items being reprocessed on every scroll
    or interaction.

    The fix maintains the callback functionality from #7497 by still allowing
    items to be added to the priority queue (for callback triggering), but
    processQueue now skips adding items that are already in readyQueue.

  - [#8002](https://github.com/scalar/scalar/pull/8002): feat(agent): add inline agent chat
  - [#7985](https://github.com/scalar/scalar/pull/7985): fix(api-reference): set fallback for mobile header sticky offset
  - [#7784](https://github.com/scalar/scalar/pull/7784): fix: resolve oauth2 relative URLs against relative server URLs
  - [#7995](https://github.com/scalar/scalar/pull/7995): feat: enable/disable agent scalar
  - [#7977](https://github.com/scalar/scalar/pull/7977): fix(api-reference): apply sidebar width variable

## 0.4.42

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.3**

## 0.4.41

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.2**

## 0.4.40

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.1**
  - [#7961](https://github.com/scalar/scalar/pull/7961): fix(agent): make agent ui responsive
  - [#7967](https://github.com/scalar/scalar/pull/7967): fix(agent): remove ui jump on uploading document

## 0.4.39

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.44.0**
  - [#7959](https://github.com/scalar/scalar/pull/7959): feat(agent): add agent scalar to localhost
  - [#7932](https://github.com/scalar/scalar/pull/7932): feat: use getExample in the references responses
  - [#7931](https://github.com/scalar/scalar/pull/7931): fix(api-reference): account for custom header and sidebar

## 0.4.38

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.17**

## 0.4.37

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.16**
  - [#7901](https://github.com/scalar/scalar/pull/7901): fix(api-reference): don't flex schema enum label

## 0.4.36

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.15**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

## 0.4.35

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.14**

## 0.4.34

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.13**

## 0.4.33

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.12**
  - [#7850](https://github.com/scalar/scalar/pull/7850): fix: remove unused workspace config
  - [#7819](https://github.com/scalar/scalar/pull/7819): feat: hide responses without content

## 0.4.32

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.11**

## 0.4.31

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.10**
  - [#7820](https://github.com/scalar/scalar/pull/7820): fix: correctly restore the auth from persistance
  - [#7814](https://github.com/scalar/scalar/pull/7814): fix: additional properties generate invalid example

## 0.4.30

### Patch Changes

- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

#### Updated Dependencies

- **@scalar/api-reference@1.43.9**
  - [#7781](https://github.com/scalar/scalar/pull/7781): fix: remove unused dependencies
    - `@floating-ui/vue`
    - `@scalar/json-magic`
    - `@scalar/object-utils`
    - `@scalar/openapi-upgrader`
    - `js-base64`
    - `type-fest`
    - `zod`

  - [#7778](https://github.com/scalar/scalar/pull/7778): fix: do not persist auth when the option is off
  - [#7802](https://github.com/scalar/scalar/pull/7802): fix: can not search in classic layout
  - [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

## 0.4.29

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.8**

## 0.4.28

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.7**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

## 0.4.27

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.6**
  - [#7761](https://github.com/scalar/scalar/pull/7761): fix: update the hooks when the configuration changes

## 0.4.26

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.5**
  - [#7745](https://github.com/scalar/scalar/pull/7745): fix: add nested array support to references
  - [#7752](https://github.com/scalar/scalar/pull/7752): Export Auth component
  - [#7746](https://github.com/scalar/scalar/pull/7746): fix: allow trailing slashes in path
  - [#7742](https://github.com/scalar/scalar/pull/7742): feat: export auth component + proxy fix

## 0.4.25

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.4**
  - [#7678](https://github.com/scalar/scalar/pull/7678): chore: add test for tagSorter
  - [#7693](https://github.com/scalar/scalar/pull/7693): feat: markdown default line height
  - [#7730](https://github.com/scalar/scalar/pull/7730): fix: ensure path params work on the client

## 0.4.24

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.3**

## 0.4.23

### Patch Changes

- [#7698](https://github.com/scalar/scalar/pull/7698): feat: update Docker Hub description

#### Updated Dependencies

- **@scalar/api-reference@1.43.2**

## 0.4.22

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.1**
  - [#7673](https://github.com/scalar/scalar/pull/7673): fix: pass in reactive auth config to client

## 0.4.21

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.43.0**
  - [#7661](https://github.com/scalar/scalar/pull/7661): feat: api client v2 integration

## 0.4.20

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.42.0**
  - [#7605](https://github.com/scalar/scalar/pull/7605): feat: api client v2 integration

## 0.4.19

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.41.1**

## 0.4.18

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.41.0**
  - [#7633](https://github.com/scalar/scalar/pull/7633): feat(api-reference): support rendering custom components for paths
  - [#7583](https://github.com/scalar/scalar/pull/7583): feat: show empty schema message for object with no properties
  - [#7597](https://github.com/scalar/scalar/pull/7597): fix: show more button appears even if tags don't have any children

## 0.4.17

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.40.9**

## 0.4.16

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.40.8**
  - [#7577](https://github.com/scalar/scalar/pull/7577): fix(api-reference): add padding to card intro in callbacks
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

## 0.4.15

### Patch Changes

#### Updated Dependencies

- **@scalar/api-reference@1.40.7**
  - [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty
  - [#7550](https://github.com/scalar/scalar/pull/7550): Fix content width in mobile layout

## 0.4.14

### Patch Changes

- Updated dependencies []:
  - @scalar/api-reference@1.40.6

## 0.4.13

### Patch Changes

- Updated dependencies []:
  - @scalar/api-reference@1.40.5

## 0.4.12

### Patch Changes

- Updated dependencies [[`2b46ee2`](https://github.com/scalar/scalar/commit/2b46ee2773023ca348e8691e1123970ca58090e5)]:
  - @scalar/api-reference@1.40.4

## 0.4.11

### Patch Changes

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/api-reference@1.40.3

## 0.4.10

### Patch Changes

- Updated dependencies [[`08d137a`](https://github.com/scalar/scalar/commit/08d137a1d9172bd51a9a401fb0101ddf90d3b1a8), [`f446bbc`](https://github.com/scalar/scalar/commit/f446bbc0b8aec7fa7314603fd48471f06c1318d5), [`b77fa53`](https://github.com/scalar/scalar/commit/b77fa5356a1ad51766b6dd6b20e10c408924a8ff)]:
  - @scalar/api-reference@1.40.2

## 0.4.9

### Patch Changes

- Updated dependencies [[`9342adc`](https://github.com/scalar/scalar/commit/9342adcd76e26a8e5eff75c1a2abee2c207b1487), [`62b5210`](https://github.com/scalar/scalar/commit/62b521092bafeb8e83e79222e13378c4a19defc8), [`425d8e1`](https://github.com/scalar/scalar/commit/425d8e1aaac26a6ec9a781431e1076ee4db3d027), [`294f9fc`](https://github.com/scalar/scalar/commit/294f9fc6cfd43cdab110deb1c851883509bc2b84)]:
  - @scalar/api-reference@1.40.1

## 0.4.8

### Patch Changes

- [#7321](https://github.com/scalar/scalar/pull/7321) [`6e084d1`](https://github.com/scalar/scalar/commit/6e084d1511a1d4318cb517d6c3c25f23ab0a2f78) Thanks [@xC0dex](https://github.com/xC0dex)! - ci: separate build and publish jobs

- Updated dependencies [[`44aeef0`](https://github.com/scalar/scalar/commit/44aeef01073801165e339163462378b7b62ff68d), [`5a108fc`](https://github.com/scalar/scalar/commit/5a108fcbc52ae7957731c23689896ba353b83d3b), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74), [`3ebff92`](https://github.com/scalar/scalar/commit/3ebff92f29d8d03d626d4000e8323528e794e755)]:
  - @scalar/api-reference@1.40.0

## 0.4.7

### Patch Changes

- Updated dependencies [[`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74), [`7859105`](https://github.com/scalar/scalar/commit/7859105f857633c8f3c945d67a21f7225844ed12)]:
  - @scalar/api-reference@1.39.3

## 0.4.6

### Patch Changes

- Updated dependencies [[`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/api-reference@1.39.2

## 0.4.5

### Patch Changes

- Updated dependencies [[`1d987e9`](https://github.com/scalar/scalar/commit/1d987e9977b145b2657bc5f8d6a67d2add958826), [`eb96d5c`](https://github.com/scalar/scalar/commit/eb96d5c1dfabde0681552ffc6ab77952c47775bb)]:
  - @scalar/api-reference@1.39.1

## 0.4.4

### Patch Changes

- Updated dependencies [[`3ecf139`](https://github.com/scalar/scalar/commit/3ecf139d1a8e7a4dd49d471fa5f74c572442ae35), [`eb022f2`](https://github.com/scalar/scalar/commit/eb022f2c8f93c84a04c0093fefe8a1e05d6ec80d), [`6f60b8d`](https://github.com/scalar/scalar/commit/6f60b8dd1cf17185ea56b1f3bcbe811acc14010b), [`23a5628`](https://github.com/scalar/scalar/commit/23a5628e73d43739e3786703c0fe539c19697733), [`6aa06b0`](https://github.com/scalar/scalar/commit/6aa06b0f843ae3d8e6771e3c02ac11ee0043a4b1), [`a796162`](https://github.com/scalar/scalar/commit/a79616220d5deb0117c2d6d191b465b36ba6ccd0), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`d9e911a`](https://github.com/scalar/scalar/commit/d9e911aad3a7fe25cc173bfc7865d990f30880c6), [`81b0a7a`](https://github.com/scalar/scalar/commit/81b0a7a4245619f03161eae639dc5834b77432b6), [`8a5a6a0`](https://github.com/scalar/scalar/commit/8a5a6a052cc05b0902b05052c80cc429ebc5a730), [`33edbf2`](https://github.com/scalar/scalar/commit/33edbf2a2648eb72ae49e36dfd289d4d57dc18e0), [`eba18d0`](https://github.com/scalar/scalar/commit/eba18d06267a163a8f91396a66f817100ee59461), [`0d9c945`](https://github.com/scalar/scalar/commit/0d9c945a696ea8b826d86f7b48ec6de4d85e64f0)]:
  - @scalar/api-reference@1.39.0

## 0.4.3

### Patch Changes

- Updated dependencies [ef98f35]
- Updated dependencies [f8efecd]
- Updated dependencies [9c65f51]
  - @scalar/api-reference@1.38.1

## 0.4.2

### Patch Changes

- Updated dependencies [debdcf6]
- Updated dependencies [a747da6]
- Updated dependencies [1e01464]
- Updated dependencies [90d54b6]
  - @scalar/api-reference@1.38.0

## 0.4.1

### Patch Changes

- Updated dependencies [008a0f3]
- Updated dependencies [f833196]
  - @scalar/api-reference@1.37.0

## 0.4.0

### Minor Changes

- 400a72b: feat: support for mounting OpenAPI documents

### Patch Changes

- Updated dependencies [894343a]
- Updated dependencies [9b7f5e4]
- Updated dependencies [8ad6af0]
- Updated dependencies [395e822]
- Updated dependencies [2b98503]
- Updated dependencies [c6736fd]
- Updated dependencies [5e268a4]
- Updated dependencies [e8915c6]
- Updated dependencies [a46a700]
  - @scalar/api-reference@1.36.3

## 0.3.1

### Patch Changes

- Updated dependencies [0b3c6fa]
  - @scalar/api-reference@1.36.2

## 0.3.0

### Minor Changes

- f6883f5: feat: rename standalone.js to scalar.js

### Patch Changes

- Updated dependencies [77337d3]
  - @scalar/api-reference@1.36.1

## 0.2.34

### Patch Changes

- Updated dependencies [2362df9]
- Updated dependencies [f0f28a9]
- Updated dependencies [003bb98]
- Updated dependencies [dd98fdc]
  - @scalar/api-reference@1.36.0

## 0.2.33

### Patch Changes

- Updated dependencies [6e92423]
- Updated dependencies [005fba9]
- Updated dependencies [724052c]
- Updated dependencies [a1f865c]
- Updated dependencies [6ee88cd]
- Updated dependencies [b5321f1]
- Updated dependencies [dcf50ef]
  - @scalar/api-reference@1.35.7

## 0.2.32

### Patch Changes

- Updated dependencies [b6a59bd]
- Updated dependencies [8f2a2f2]
  - @scalar/api-reference@1.35.6

## 0.2.31

### Patch Changes

- Updated dependencies [4e7e8a9]
  - @scalar/api-reference@1.35.5

## 0.2.30

### Patch Changes

- @scalar/api-reference@1.35.4

## 0.2.29

### Patch Changes

- Updated dependencies [821717b]
- Updated dependencies [821717b]
- Updated dependencies [425a954]
  - @scalar/api-reference@1.35.3

## 0.2.28

### Patch Changes

- @scalar/api-reference@1.35.2

## 0.2.27

### Patch Changes

- @scalar/api-reference@1.35.1

## 0.2.26

### Patch Changes

- Updated dependencies [714b197]
- Updated dependencies [792c937]
- Updated dependencies [f918582]
- Updated dependencies [549eb02]
- Updated dependencies [3473e08]
- Updated dependencies [a6ae22a]
- Updated dependencies [94e4762]
- Updated dependencies [d5c1d0c]
- Updated dependencies [2077f01]
- Updated dependencies [0e747c7]
- Updated dependencies [697f1d0]
- Updated dependencies [5ad329e]
  - @scalar/api-reference@1.35.0

## 0.2.25

### Patch Changes

- Updated dependencies [50032be]
- Updated dependencies [88385b1]
  - @scalar/api-reference@1.34.6

## 0.2.24

### Patch Changes

- Updated dependencies [86d29c1]
  - @scalar/api-reference@1.34.5

## 0.2.23

### Patch Changes

- Updated dependencies [bbef120]
- Updated dependencies [24883ab]
- Updated dependencies [a1429ca]
- Updated dependencies [e499aee]
- Updated dependencies [845e850]
- Updated dependencies [66b18fc]
- Updated dependencies [6eb7c4f]
- Updated dependencies [4e06829]
- Updated dependencies [5f022b5]
- Updated dependencies [2b89e6f]
- Updated dependencies [6a88108]
- Updated dependencies [c838a3f]
- Updated dependencies [75d84ed]
- Updated dependencies [929df42]
- Updated dependencies [0804cfc]
  - @scalar/api-reference@1.34.4

## 0.2.22

### Patch Changes

- Updated dependencies [97f199a]
- Updated dependencies [0d502cb]
- Updated dependencies [3de82ac]
- Updated dependencies [58b9321]
- Updated dependencies [2c74892]
  - @scalar/api-reference@1.34.3

## 0.2.21

### Patch Changes

- Updated dependencies [83625c6]
  - @scalar/api-reference@1.34.2

## 0.2.20

### Patch Changes

- Updated dependencies [4d05839]
  - @scalar/api-reference@1.34.1

## 0.2.19

### Patch Changes

- Updated dependencies [f838a47]
- Updated dependencies [94b5d0a]
- Updated dependencies [0f4a784]
- Updated dependencies [5301a80]
- Updated dependencies [8113963]
- Updated dependencies [2888e18]
- Updated dependencies [fb0c254]
  - @scalar/api-reference@1.34.0

## 0.2.18

### Patch Changes

- Updated dependencies [14a737c]
- Updated dependencies [628d44c]
- Updated dependencies [092626d]
- Updated dependencies [9c157f1]
- Updated dependencies [ce9b7ff]
- Updated dependencies [f65f1fc]
- Updated dependencies [4ea9dab]
- Updated dependencies [8d24b91]
- Updated dependencies [7031d9c]
- Updated dependencies [1913f97]
- Updated dependencies [0f41af6]
- Updated dependencies [2e2f50a]
- Updated dependencies [956a2d1]
- Updated dependencies [7ee81f4]
- Updated dependencies [94d6d0c]
- Updated dependencies [d29c455]
- Updated dependencies [319fb56]
- Updated dependencies [24c9d4c]
- Updated dependencies [c0d6793]
- Updated dependencies [6953c9f]
- Updated dependencies [72924f6]
- Updated dependencies [6f12d2e]
- Updated dependencies [8795629]
- Updated dependencies [515162c]
- Updated dependencies [f3d0216]
- Updated dependencies [7555e44]
- Updated dependencies [af22451]
- Updated dependencies [a5534e6]
- Updated dependencies [6b6c72c]
  - @scalar/api-reference@1.33.0

## 0.2.17

### Patch Changes

- Updated dependencies [3eb8171]
- Updated dependencies [60c7bef]
- Updated dependencies [716a83a]
- Updated dependencies [9b4417b]
- Updated dependencies [2ace00b]
- Updated dependencies [fb62e1b]
- Updated dependencies [cac47ea]
- Updated dependencies [2ace00b]
  - @scalar/api-reference@1.32.10

## 0.2.16

### Patch Changes

- Updated dependencies [8c6f6fe]
  - @scalar/api-reference@1.32.9

## 0.2.15

### Patch Changes

- Updated dependencies [a04cc15]
- Updated dependencies [b5bcce7]
- Updated dependencies [97721b5]
- Updated dependencies [9978a16]
- Updated dependencies [8a67f4f]
  - @scalar/api-reference@1.32.8

## 0.2.14

### Patch Changes

- Updated dependencies [a85480e]
- Updated dependencies [1a6c0a4]
- Updated dependencies [9be7ca9]
- Updated dependencies [c2ff19e]
- Updated dependencies [7325520]
- Updated dependencies [134c455]
  - @scalar/api-reference@1.32.7

## 0.2.13

### Patch Changes

- Updated dependencies [6a7509a]
- Updated dependencies [80acf84]
  - @scalar/api-reference@1.32.6

## 0.2.12

### Patch Changes

- Updated dependencies [5de7e25]
  - @scalar/api-reference@1.32.5

## 0.2.11

### Patch Changes

- Updated dependencies [b420f18]
- Updated dependencies [e8f1856]
- Updated dependencies [cacadd5]
- Updated dependencies [ad2e3e6]
- Updated dependencies [cacadd5]
- Updated dependencies [495588a]
- Updated dependencies [67d8b9a]
- Updated dependencies [93b1140]
- Updated dependencies [4295067]
- Updated dependencies [8457fde]
- Updated dependencies [2dc9f8d]
- Updated dependencies [cacadd5]
- Updated dependencies [0474f02]
- Updated dependencies [7ea11c1]
- Updated dependencies [bd3b6d4]
- Updated dependencies [3fdc2f2]
  - @scalar/api-reference@1.32.4

## 0.2.10

### Patch Changes

- Updated dependencies [08e1e84]
  - @scalar/api-reference@1.32.3

## 0.2.9

### Patch Changes

- Updated dependencies [4e0caa1]
- Updated dependencies [4d29320]
- Updated dependencies [2d7f995]
  - @scalar/api-reference@1.32.2

## 0.2.8

### Patch Changes

- Updated dependencies [98ff011]
  - @scalar/api-reference@1.32.1

## 0.2.7

### Patch Changes

- 0d76a1f: chore: improved ci
- Updated dependencies [533469b]
- Updated dependencies [a70bcce]
- Updated dependencies [6ac48c8]
- Updated dependencies [8d8e427]
- Updated dependencies [b7ff99a]
- Updated dependencies [fed71e0]
- Updated dependencies [a983428]
- Updated dependencies [3393c83]
  - @scalar/api-reference@1.32.0

## 0.2.6

### Patch Changes

- Updated dependencies [c907685]
- Updated dependencies [cd7e1b1]
- Updated dependencies [3abe906]
- Updated dependencies [42bc960]
- Updated dependencies [1468280]
  - @scalar/api-reference@1.31.18

## 0.2.5

### Patch Changes

- Updated dependencies [ca18c0b]
  - @scalar/api-reference@1.31.17

## 0.2.4

### Patch Changes

- Updated dependencies [699df60]
  - @scalar/api-reference@1.31.16

## 0.2.3

### Patch Changes

- Updated dependencies [5f08a45]
- Updated dependencies [287eae4]
- Updated dependencies [161733e]
  - @scalar/api-reference@1.31.15

## 0.2.2

### Patch Changes

- Updated dependencies [0a94952]
- Updated dependencies [0e67143]
  - @scalar/api-reference@1.31.14

## 0.2.1

### Patch Changes

- Updated dependencies [482aaf5]
- Updated dependencies [a567796]
  - @scalar/api-reference@1.31.13

## 0.2.0

### Minor Changes

- 0a4990f: feat(docker): initial API Reference for docker

### Patch Changes

- Updated dependencies [796f87f]
  - @scalar/api-reference@1.31.12
