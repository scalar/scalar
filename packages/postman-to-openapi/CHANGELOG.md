# @scalar/postman-to-openapi

## 0.7.43

No changes in this release.

## 0.7.42

No changes in this release.

## 0.7.41

### Patch Changes

- [#11508](https://github.com/scalar/scalar/pull/11508): Detect the `[required]` marker in Postman form-data descriptions regardless of case or position, and strip it from the imported description, matching how query and header parameters are handled.
- [#11507](https://github.com/scalar/scalar/pull/11507): Keep colons inside Postman request path segments literal instead of converting them into path parameters, so URLs like `/v1/operations:batchGet` import correctly.

## 0.7.40

No changes in this release.

## 0.7.39

### Patch Changes

- [#11341](https://github.com/scalar/scalar/pull/11341): fix: infer string schemas for blank Postman query and header values and for non-finite numbers. When merging requests, use populated examples to infer the shared parameter type and preserve blank and valueless examples.

## 0.7.38

### Patch Changes

- [#11288](https://github.com/scalar/scalar/pull/11288): fix: Infer response schemas from parsed JSON bodies, including mixed arrays, and preserve plain-text response examples.

## 0.7.37

### Patch Changes

- [#11245](https://github.com/scalar/scalar/pull/11245): fix: keep parameters that share a name in different locations

## 0.7.36

### Patch Changes

- [#11172](https://github.com/scalar/scalar/pull/11172): Fix invalid empty `responses` on merged Postman operations that have no saved responses.

## 0.7.35

### Patch Changes

- [#11125](https://github.com/scalar/scalar/pull/11125): Fix Postman imports that use structured descriptions on query parameters.

## 0.7.34

### Patch Changes

- [#11092](https://github.com/scalar/scalar/pull/11092): Preserve folder authentication inheritance when converting collections and selected requests or folders.
  Keep distinct authentication schemes separate so folder overrides do not change sibling authentication.
- [#11093](https://github.com/scalar/scalar/pull/11093): Preserve GraphQL queries and variables with explicit request body properties, and use the declared media type or application/octet-stream for file request bodies.

## 0.7.33

### Patch Changes

- [#11076](https://github.com/scalar/scalar/pull/11076): Skip Postman auth types that OpenAPI cannot describe, such as AWS Signature, OAuth 1.0 and Hawk, instead of failing the whole conversion, convert digest auth to an HTTP digest scheme, and read the API key name and location from apikey auth, naming every key other than the default `api_key` header after its location and name so different keys no longer overwrite each other.
- [#11072](https://github.com/scalar/scalar/pull/11072): Import Postman form-data and urlencoded request bodies as named form rows, so the API client sends every field, code examples show the real field names and disabled rows stay disabled. Keep repeated keys in order, leave file fields empty until a file is attached, list repeated required fields once and keep fields named like `__proto__` in the schema.
- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.7.32

### Patch Changes

- [#11055](https://github.com/scalar/scalar/pull/11055): fix: wrap saved response bodies in an example object

  Saved Postman responses were written straight into `examples.default`, so the converted document failed OpenAPI 3.1 validation and tools reading `examples.default.value` got nothing. The body now goes into `value`, the same way request body examples already work. Non-JSON bodies are kept as plain strings instead of `{ rawContent }` objects.

## 0.7.31

No changes in this release.

## 0.7.30

## 0.7.29

## 0.7.28

## 0.7.27

### Patch Changes

- [#10559](https://github.com/scalar/scalar/pull/10559): Clean up Biome warnings in package code and tests. Handle rejected debounced callbacks and await streaming writes.
- [#10506](https://github.com/scalar/scalar/pull/10506): Organize imports consistently with the checks enforced in CI.

## 0.7.26

## 0.7.25

## 0.7.24

## 0.7.23

## 0.7.22

## 0.7.21

## 0.7.20

### Patch Changes

- [#10140](https://github.com/scalar/scalar/pull/10140): Replace redundant type assertions with compiler-checked annotations, typed accumulators, and existing guards across helpers, API conversion, request handling, and schema rendering.

  Narrow DOM elements and caught errors before accessing their properties. Correct header lookup to include missing values and handle them during PowerShell snippet generation.

  Validate release-note provider responses, represent unresolved references and absent groups in helper return types, and require narrowing merged object values. Preserve AsyncAPI broker credentials separately from HTTP authentication schemes.

## 0.7.19

## 0.7.18

## 0.7.17

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.7.16

## 0.7.15

## 0.7.14

## 0.7.13

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.7.12

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.7.11

## 0.7.10

## 0.7.9

## 0.7.8

## 0.7.7

## 0.7.6

## 0.7.5

## 0.7.4

## 0.7.3

## 0.7.2

## 0.7.1

## 0.7.0

### Minor Changes

- [#8904](https://github.com/scalar/scalar/pull/8904): feat: don't keep all headers

### Patch Changes

- [#8901](https://github.com/scalar/scalar/pull/8901): fix fixture generation formatting by writing output textures with 2-space indented JSON so regeneration does not produce noisy diffs when data is unchanged
- [#8901](https://github.com/scalar/scalar/pull/8901): Move Postman conversion fixtures into the repository and update tests to read local fixture files instead of downloading from cloud storage.
- [#8899](https://github.com/scalar/scalar/pull/8899): resolve Postman `{{variables}}` in server URLs by substituting collection variable values and emitting OpenAPI server variables when values are unresolved or recursive
- [#8900](https://github.com/scalar/scalar/pull/8900): fix(postman-to-openapi): preserve tag context when folder description is an empty string
- [#8900](https://github.com/scalar/scalar/pull/8900): feat(postman-to-openapi): default to leaf-based tag naming with chain fallback option
- [#8895](https://github.com/scalar/scalar/pull/8895): fix: omit response content for no-body status codes by default

## 0.6.3

### Patch Changes

- [#8903](https://github.com/scalar/scalar/pull/8903): fix: share Postman collection detection from postman-to-openapi
- [#8902](https://github.com/scalar/scalar/pull/8902): Preserve merged Postman request variants by carrying request-specific examples for parameters and request bodies, unioning status-code responses derived from request names, and concatenating pre-request and post-response script extensions when operations collapse into one path/method.
- [#8898](https://github.com/scalar/scalar/pull/8898): merge structurally equivalent paths that only differ by path parameter names and align path parameter definitions with the canonical path
- [#8887](https://github.com/scalar/scalar/pull/8887): fix: invalid json body handling and add root document for bulk operation selection
- [#8897](https://github.com/scalar/scalar/pull/8897): fix postman-to-openapi response descriptions to use status-aware defaults and parse named examples

## 0.6.2

## 0.6.1

## 0.6.0

### Minor Changes

- [#8511](https://github.com/scalar/scalar/pull/8511): feat: support duplicate operations

## 0.5.3

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.5.2

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.4.1**
  - [#8420](https://github.com/scalar/scalar/pull/8420): fix TypeScript access to navigator.userAgentData in isMacOS without ts-expect-error

## 0.5.1

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.4.0**
  - [#8336](https://github.com/scalar/scalar/pull/8336): feat: support flushing any pending operations

## 0.5.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-types@0.6.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/helpers@0.3.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.4.10

### Patch Changes

#### Updated Dependencies

- **@scalar/openapi-types@0.5.4**
  - [#8275](https://github.com/scalar/scalar/pull/8275): fix(openapi-types): make the `$ref` property in the `ReferenceObject` type required

- **@scalar/helpers@0.2.18**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

## 0.4.9

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.17**
  - [#8310](https://github.com/scalar/scalar/pull/8310): refactor: move helpers to the helpers package to share primitive helpers

## 0.4.8

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.16**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script

## 0.4.7

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.15**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

## 0.4.6

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.14**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

## 0.4.5

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.13**
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb

## 0.4.4

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.12**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

## 0.4.3

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.11**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

## 0.4.2

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.10**
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

## 0.4.1

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.9**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

## 0.4.0

### Minor Changes

- [#7571](https://github.com/scalar/scalar/pull/7571): feat: major refactor, improves everything, keeps all the data now

## 0.3.60

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.8**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

## 0.3.59

### Patch Changes

- [#7626](https://github.com/scalar/scalar/pull/7626): fix: remove `@scalar/oas-utils` unused dependency

## 0.3.58

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.17**

## 0.3.57

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.7**
  - [#7720](https://github.com/scalar/scalar/pull/7720): feat: escape XML in json2xml

- **@scalar/oas-utils@0.6.16**

## 0.3.56

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.15**

## 0.3.55

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.6**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

- **@scalar/oas-utils@0.6.14**

## 0.3.54

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.5**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

- **@scalar/oas-utils@0.6.13**

## 0.3.53

### Patch Changes

#### Updated Dependencies

- **@scalar/oas-utils@0.6.12**

## 0.3.52

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.4**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

- **@scalar/oas-utils@0.6.11**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

## 0.3.51

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.3**
  - [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty

- **@scalar/oas-utils@0.6.10**

## 0.3.50

### Patch Changes

- Updated dependencies []:
  - @scalar/oas-utils@0.6.9
  - @scalar/helpers@0.2.2
  - @scalar/openapi-types@0.5.3

## 0.3.49

### Patch Changes

- Updated dependencies [[`f7c24e4`](https://github.com/scalar/scalar/commit/f7c24e4995580649dbc3cb87007a683f5dd91f7c)]:
  - @scalar/helpers@0.2.2
  - @scalar/oas-utils@0.6.8

## 0.3.48

### Patch Changes

- Updated dependencies [[`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a), [`21aa62e`](https://github.com/scalar/scalar/commit/21aa62e2ebdd262cb5aa53658c3b659736660722), [`72cd82f`](https://github.com/scalar/scalar/commit/72cd82fb8df63a9e5d0db1202978aebfefd0457a)]:
  - @scalar/oas-utils@0.6.7
  - @scalar/helpers@0.2.1
  - @scalar/openapi-types@0.5.3

## 0.3.47

### Patch Changes

- Updated dependencies [[`9ec8adf`](https://github.com/scalar/scalar/commit/9ec8adfea017333dee5bc3949104232f7dc57f4a)]:
  - @scalar/helpers@0.2.0
  - @scalar/oas-utils@0.6.6

## 0.3.46

### Patch Changes

- Updated dependencies [[`a164d76`](https://github.com/scalar/scalar/commit/a164d76f21437b3a35210d62a996b6c9d483e5a4), [`bfd814a`](https://github.com/scalar/scalar/commit/bfd814a4219660face190041cc4845182b56ab03), [`86f028d`](https://github.com/scalar/scalar/commit/86f028deb0b456f923edd261f5f4b0fa9b616b7d)]:
  - @scalar/openapi-types@0.5.2
  - @scalar/helpers@0.1.3
  - @scalar/oas-utils@0.6.5

## 0.3.45

### Patch Changes

- Updated dependencies [[`d86f1d6`](https://github.com/scalar/scalar/commit/d86f1d6911ecbca70b011a2a0efb6d6e0eca59bb), [`0519a33`](https://github.com/scalar/scalar/commit/0519a33c7d3f3cf65b93b37392c51d3c0586cbab), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74)]:
  - @scalar/helpers@0.1.2
  - @scalar/oas-utils@0.6.4
  - @scalar/openapi-types@0.5.1

## 0.3.44

### Patch Changes

- Updated dependencies [[`9c9dbba`](https://github.com/scalar/scalar/commit/9c9dbbaa940667303f0ace59469fd78c2a741937), [`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74)]:
  - @scalar/helpers@0.1.1
  - @scalar/oas-utils@0.6.3

## 0.3.43

### Patch Changes

- Updated dependencies [[`fddf294`](https://github.com/scalar/scalar/commit/fddf294b00dd8c9eb5c713c338f2ec6e3f62523d), [`c1ecd0c`](https://github.com/scalar/scalar/commit/c1ecd0c6096f3fbe2e3d8ad3794ea718bb6bce66), [`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/helpers@0.1.0
  - @scalar/oas-utils@0.6.2

## 0.3.42

### Patch Changes

- Updated dependencies []:
  - @scalar/oas-utils@0.6.1

## 0.3.41

### Patch Changes

- Updated dependencies [[`2239843`](https://github.com/scalar/scalar/commit/2239843150ed16d1ca35b0b1f8e90cd3e35be7ce), [`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a), [`9661e81`](https://github.com/scalar/scalar/commit/9661e81907d1a9b74ba30f270f2d6c8e49834cd5), [`81b0a7a`](https://github.com/scalar/scalar/commit/81b0a7a4245619f03161eae639dc5834b77432b6), [`0319b8a`](https://github.com/scalar/scalar/commit/0319b8a8652a50667776b2e9fd27c3e15b34f765)]:
  - @scalar/openapi-types@0.5.1
  - @scalar/helpers@0.0.13
  - @scalar/oas-utils@0.6.0

## 0.3.40

### Patch Changes

- Updated dependencies [3f6d0b9]
- Updated dependencies [f8efecd]
- Updated dependencies [f69e7cc]
  - @scalar/helpers@0.0.12
  - @scalar/oas-utils@0.5.2
  - @scalar/openapi-types@0.5.0

## 0.3.39

### Patch Changes

- Updated dependencies [15c4240]
- Updated dependencies [debdcf6]
  - @scalar/openapi-types@0.4.1
  - @scalar/oas-utils@0.5.1

## 0.3.38

### Patch Changes

- Updated dependencies [008a0f3]
- Updated dependencies [f833196]
  - @scalar/openapi-types@0.4.0
  - @scalar/oas-utils@0.5.0

## 0.3.37

### Patch Changes

- @scalar/oas-utils@0.4.34

## 0.3.36

### Patch Changes

- @scalar/oas-utils@0.4.33

## 0.3.35

### Patch Changes

- @scalar/oas-utils@0.4.32

## 0.3.34

### Patch Changes

- @scalar/oas-utils@0.4.31

## 0.3.33

### Patch Changes

- @scalar/oas-utils@0.4.30

## 0.3.32

### Patch Changes

- Updated dependencies [bff46e5]
  - @scalar/helpers@0.0.11
  - @scalar/oas-utils@0.4.29

## 0.3.31

### Patch Changes

- @scalar/oas-utils@0.4.28

## 0.3.30

### Patch Changes

- @scalar/oas-utils@0.4.27

## 0.3.29

### Patch Changes

- Updated dependencies [821717b]
  - @scalar/oas-utils@0.4.26
  - @scalar/helpers@0.0.10

## 0.3.28

### Patch Changes

- @scalar/oas-utils@0.4.25

## 0.3.27

### Patch Changes

- @scalar/oas-utils@0.4.24

## 0.3.26

### Patch Changes

- Updated dependencies [714b197]
- Updated dependencies [98c55d0]
- Updated dependencies [cededd8]
- Updated dependencies [a6ae22a]
- Updated dependencies [0e747c7]
- Updated dependencies [976366f]
  - @scalar/oas-utils@0.4.23
  - @scalar/helpers@0.0.9

## 0.3.25

### Patch Changes

- @scalar/oas-utils@0.4.22

## 0.3.24

### Patch Changes

- Updated dependencies [e2272a1]
- Updated dependencies [b6f4b60]
  - @scalar/oas-utils@0.4.21

## 0.3.23

### Patch Changes

- Updated dependencies [bbef120]
- Updated dependencies [a1429ca]
- Updated dependencies [66b18fc]
- Updated dependencies [5f022b5]
  - @scalar/oas-utils@0.4.20
  - @scalar/helpers@0.0.8
  - @scalar/openapi-types@0.3.7

## 0.3.22

### Patch Changes

- Updated dependencies [3de82ac]
  - @scalar/oas-utils@0.4.19
  - @scalar/helpers@0.0.7
  - @scalar/openapi-types@0.3.7

## 0.3.21

### Patch Changes

- Updated dependencies [46bfd2f]
  - @scalar/oas-utils@0.4.18

## 0.3.20

### Patch Changes

- Updated dependencies [46ebe6e]
  - @scalar/oas-utils@0.4.17

## 0.3.19

### Patch Changes

- Updated dependencies [ccf875a]
- Updated dependencies [94d6d0c]
- Updated dependencies [c0d6793]
- Updated dependencies [b957a2c]
- Updated dependencies [f3d0216]
  - @scalar/openapi-types@0.3.7
  - @scalar/oas-utils@0.4.16
  - @scalar/helpers@0.0.7

## 0.3.18

### Patch Changes

- @scalar/oas-utils@0.4.15

## 0.3.17

### Patch Changes

- Updated dependencies [591562f]
  - @scalar/openapi-types@0.3.6
  - @scalar/oas-utils@0.4.14

## 0.3.16

### Patch Changes

- Updated dependencies [71958fd]
  - @scalar/oas-utils@0.4.13

## 0.3.15

### Patch Changes

- Updated dependencies [c826b3e]
- Updated dependencies [80acf84]
  - @scalar/oas-utils@0.4.12

## 0.3.14

### Patch Changes

- Updated dependencies [58287f8]
- Updated dependencies [74fdc0e]
  - @scalar/oas-utils@0.4.11

## 0.3.13

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/openapi-types@0.3.5
  - @scalar/oas-utils@0.4.10
  - @scalar/helpers@0.0.6

## 0.3.12

### Patch Changes

- Updated dependencies [533469b]
- Updated dependencies [23b150b]
  - @scalar/openapi-types@0.3.4
  - @scalar/oas-utils@0.4.9
  - @scalar/helpers@0.0.5

## 0.3.11

### Patch Changes

- @scalar/oas-utils@0.4.8

## 0.3.10

### Patch Changes

- @scalar/oas-utils@0.4.7

## 0.3.9

### Patch Changes

- Updated dependencies [979139e]
- Updated dependencies [aaf90bf]
  - @scalar/oas-utils@0.4.6

## 0.3.8

### Patch Changes

- Updated dependencies [2974dd6]
- Updated dependencies [221e35f]
  - @scalar/oas-utils@0.4.5
  - @scalar/openapi-types@0.3.3
  - @scalar/helpers@0.0.4

## 0.3.7

### Patch Changes

- Updated dependencies [8bc9f20]
  - @scalar/helpers@0.0.3
  - @scalar/oas-utils@0.4.4

## 0.3.6

### Patch Changes

- 8165b3b: feat(helpers): added new helpers package
- Updated dependencies [8165b3b]
- Updated dependencies [05c22c7]
  - @scalar/oas-utils@0.4.3
  - @scalar/helpers@0.0.2
  - @scalar/openapi-types@0.3.2

## 0.3.5

### Patch Changes

- Updated dependencies [7ca47ab]
  - @scalar/oas-utils@0.4.2

## 0.3.4

### Patch Changes

- @scalar/oas-utils@0.4.1

## 0.3.3

### Patch Changes

- Updated dependencies [1e87feb]
- Updated dependencies [cad6277]
  - @scalar/oas-utils@0.4.0
  - @scalar/openapi-types@0.3.1

## 0.3.2

### Patch Changes

- Updated dependencies [151ef09]
- Updated dependencies [442c0a3]
  - @scalar/oas-utils@0.3.2

## 0.3.1

### Patch Changes

- Updated dependencies [4440949]
  - @scalar/oas-utils@0.3.1
  - @scalar/openapi-types@0.3.1

## 0.3.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- Updated dependencies [30bab1d]
- Updated dependencies [483ca93]
  - @scalar/oas-utils@0.3.0
  - @scalar/openapi-types@0.3.0

## 0.2.17

### Patch Changes

- @scalar/oas-utils@0.2.144

## 0.2.16

### Patch Changes

- Updated dependencies [cb9428c]
- Updated dependencies [67aa0f4]
  - @scalar/openapi-types@0.2.3
  - @scalar/oas-utils@0.2.143

## 0.2.15

### Patch Changes

- Updated dependencies [cd6cf24]
  - @scalar/oas-utils@0.2.142

## 0.2.14

### Patch Changes

- 8c7bad8: chore: move build tooling to esbuild
- Updated dependencies [8c7bad8]
  - @scalar/openapi-types@0.2.2
  - @scalar/oas-utils@0.2.141

## 0.2.13

### Patch Changes

- Updated dependencies [e8457cb]
  - @scalar/oas-utils@0.2.140

## 0.2.12

### Patch Changes

- Updated dependencies [d2f27f4]
  - @scalar/oas-utils@0.2.139

## 0.2.11

### Patch Changes

- Updated dependencies [5d24800]
  - @scalar/oas-utils@0.2.138

## 0.2.10

### Patch Changes

- @scalar/oas-utils@0.2.137
- @scalar/openapi-types@0.2.1

## 0.2.9

### Patch Changes

- Updated dependencies [eb4854d]
  - @scalar/oas-utils@0.2.136

## 0.2.8

### Patch Changes

- Updated dependencies [fa8ed84]
- Updated dependencies [fa8ed84]
- Updated dependencies [8d54857]
  - @scalar/openapi-types@0.2.1
  - @scalar/oas-utils@0.2.135

## 0.2.7

### Patch Changes

- @scalar/oas-utils@0.2.134

## 0.2.6

### Patch Changes

- Updated dependencies [e489824]
  - @scalar/oas-utils@0.2.133

## 0.2.5

### Patch Changes

- Updated dependencies [c5047ee]
  - @scalar/oas-utils@0.2.132

## 0.2.4

### Patch Changes

- Updated dependencies [4abe4f8]
  - @scalar/oas-utils@0.2.131

## 0.2.3

### Patch Changes

- @scalar/oas-utils@0.2.130

## 0.2.2

### Patch Changes

- @scalar/oas-utils@0.2.129

## 0.2.1

### Patch Changes

- Updated dependencies [18b1be9]
  - @scalar/oas-utils@0.2.128

## 0.2.0

### Minor Changes

- 018e8b2: feat: import Postman post-response scripts

### Patch Changes

- 018e8b2: feat: cleaner Postman import (no 'default' tag, no made up responses)
- 018e8b2: fix: /raw and / paths are handled specifically
- Updated dependencies [bf961b1]
- Updated dependencies [a176b7e]
  - @scalar/oas-utils@0.2.127

## 0.1.49

### Patch Changes

- Updated dependencies [a571d36]
  - @scalar/oas-utils@0.2.126

## 0.1.48

### Patch Changes

- Updated dependencies [e62e677]
- Updated dependencies [e62e677]
- Updated dependencies [82f16a5]
- Updated dependencies [04e27a1]
- Updated dependencies [846d015]
  - @scalar/openapi-types@0.2.0
  - @scalar/oas-utils@0.2.125

## 0.1.47

### Patch Changes

- Updated dependencies [0de80ae]
  - @scalar/oas-utils@0.2.124

## 0.1.46

### Patch Changes

- Updated dependencies [52f6f4c]
  - @scalar/oas-utils@0.2.123

## 0.1.45

### Patch Changes

- @scalar/oas-utils@0.2.122

## 0.1.44

### Patch Changes

- Updated dependencies [0f13162]
- Updated dependencies [0212daa]
  - @scalar/oas-utils@0.2.121

## 0.1.43

### Patch Changes

- Updated dependencies [cd75eeb]
  - @scalar/oas-utils@0.2.120

## 0.1.42

### Patch Changes

- @scalar/oas-utils@0.2.119

## 0.1.41

### Patch Changes

- @scalar/oas-utils@0.2.118

## 0.1.40

### Patch Changes

- @scalar/oas-utils@0.2.117

## 0.1.39

### Patch Changes

- Updated dependencies [ab98841]
- Updated dependencies [db9ebbc]
  - @scalar/oas-utils@0.2.116

## 0.1.38

### Patch Changes

- @scalar/oas-utils@0.2.115

## 0.1.37

### Patch Changes

- Updated dependencies [fb22645]
  - @scalar/oas-utils@0.2.114

## 0.1.36

### Patch Changes

- Updated dependencies [a31973c]
  - @scalar/oas-utils@0.2.113

## 0.1.35

### Patch Changes

- @scalar/oas-utils@0.2.112

## 0.1.34

### Patch Changes

- Updated dependencies [89d8b75]
- Updated dependencies [8a04b8d]
- Updated dependencies [1459ce7]
- Updated dependencies [8a04b8d]
  - @scalar/oas-utils@0.2.111
  - @scalar/openapi-types@0.1.9

## 0.1.33

### Patch Changes

- @scalar/oas-utils@0.2.110

## 0.1.32

### Patch Changes

- Updated dependencies [4db5161]
  - @scalar/oas-utils@0.2.109

## 0.1.31

### Patch Changes

- Updated dependencies [9fc97da]
- Updated dependencies [12088f1]
- Updated dependencies [c10bbf5]
  - @scalar/oas-utils@0.2.108
  - @scalar/openapi-types@0.1.9

## 0.1.30

### Patch Changes

- Updated dependencies [e350f23]
- Updated dependencies [738d21c]
  - @scalar/openapi-types@0.1.8
  - @scalar/oas-utils@0.2.107

## 0.1.29

### Patch Changes

- Updated dependencies [ed92564]
  - @scalar/oas-utils@0.2.106

## 0.1.28

### Patch Changes

- fa6afe8: chore: code formatting
- 1223c1f: chore: code style
- Updated dependencies [54fdfcb]
  - @scalar/oas-utils@0.2.105
  - @scalar/openapi-types@0.1.7

## 0.1.27

### Patch Changes

- Updated dependencies [f500435]
- Updated dependencies [da5cf08]
- Updated dependencies [b5727ef]
- Updated dependencies [4de3124]
- Updated dependencies [34e6f52]
  - @scalar/oas-utils@0.2.104

## 0.1.26

### Patch Changes

- Updated dependencies [0f5df68]
- Updated dependencies [937f791]
  - @scalar/oas-utils@0.2.103

## 0.1.25

### Patch Changes

- Updated dependencies [a34f834]
- Updated dependencies [ef98b9c]
- Updated dependencies [a34f834]
- Updated dependencies [ebdf762]
- Updated dependencies [f9bf5f1]
  - @scalar/oas-utils@0.2.102
  - @scalar/openapi-types@0.1.7

## 0.1.24

### Patch Changes

- Updated dependencies [be34e7d]
  - @scalar/oas-utils@0.2.101

## 0.1.23

### Patch Changes

- Updated dependencies [12e7232]
- Updated dependencies [901970f]
- Updated dependencies [f1f39b0]
  - @scalar/oas-utils@0.2.100

## 0.1.22

### Patch Changes

- Updated dependencies [c803e2d]
  - @scalar/oas-utils@0.2.99

## 0.1.21

### Patch Changes

- @scalar/oas-utils@0.2.98

## 0.1.20

### Patch Changes

- Updated dependencies [7df4472]
- Updated dependencies [13333e6]
  - @scalar/oas-utils@0.2.97
  - @scalar/openapi-types@0.1.6

## 0.1.19

### Patch Changes

- Updated dependencies [cf0e7b1]
  - @scalar/oas-utils@0.2.96

## 0.1.18

### Patch Changes

- Updated dependencies [3156ecd]
  - @scalar/oas-utils@0.2.95

## 0.1.17

### Patch Changes

- Updated dependencies [a36fada]
  - @scalar/oas-utils@0.2.94

## 0.1.16

### Patch Changes

- Updated dependencies [ca2d98b]
  - @scalar/oas-utils@0.2.93

## 0.1.15

### Patch Changes

- Updated dependencies [02b4201]
  - @scalar/oas-utils@0.2.92

## 0.1.14

### Patch Changes

- @scalar/oas-utils@0.2.91

## 0.1.13

### Patch Changes

- Updated dependencies [573d113]
- Updated dependencies [c263aaf]
  - @scalar/oas-utils@0.2.90

## 0.1.12

### Patch Changes

- @scalar/oas-utils@0.2.89

## 0.1.11

### Patch Changes

- @scalar/oas-utils@0.2.88

## 0.1.10

### Patch Changes

- Updated dependencies [8017ff9]
  - @scalar/oas-utils@0.2.87

## 0.1.9

### Patch Changes

- Updated dependencies [3eb0d11]
- Updated dependencies [b66a85c]
  - @scalar/oas-utils@0.2.86

## 0.1.8

### Patch Changes

- eeb2a8b: fix: postman examples are misinterpreted as folders
- Updated dependencies [3b4a788]
- Updated dependencies [4c5be96]
- Updated dependencies [4c5be96]
  - @scalar/oas-utils@0.2.85

## 0.1.7

### Patch Changes

- Updated dependencies [9b4f85d]
  - @scalar/oas-utils@0.2.84

## 0.1.6

### Patch Changes

- Updated dependencies [f524411]
- Updated dependencies [10c9016]
- Updated dependencies [b11294c]
  - @scalar/oas-utils@0.2.83

## 0.1.5

### Patch Changes

- Updated dependencies [6389557]
  - @scalar/oas-utils@0.2.82

## 0.1.4

### Patch Changes

- @scalar/oas-utils@0.2.81

## 0.1.3

### Patch Changes

- @scalar/oas-utils@0.2.80

## 0.1.2

### Patch Changes

- Updated dependencies [6dd7eda]
  - @scalar/oas-utils@0.2.79

## 0.1.1

### Patch Changes

- Updated dependencies [daa2663]
- Updated dependencies [37abd4f]
  - @scalar/oas-utils@0.2.78

## 0.1.0

### Minor Changes

- a0bcd23: hello world :)

### Patch Changes

- Updated dependencies [44a7100]
  - @scalar/oas-utils@0.2.77
