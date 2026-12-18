# @scalar/express-api-reference

## 0.10.51

No changes in this release.

## 0.10.50

No changes in this release.

## 0.10.49

No changes in this release.

## 0.10.48

No changes in this release.

## 0.10.47

No changes in this release.

## 0.10.46

No changes in this release.

## 0.10.45

No changes in this release.

## 0.10.44

No changes in this release.

## 0.10.43

No changes in this release.

## 0.10.42

### Patch Changes

- [#11217](https://github.com/scalar/scalar/pull/11217): Add `Scalar` as the recommended Express middleware export and deprecate `apiReference` as an alias.

## 0.10.41

No changes in this release.

## 0.10.40

No changes in this release.

## 0.10.39

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.10.38

No changes in this release.

## 0.10.37

No changes in this release.

## 0.10.36

## 0.10.35

## 0.10.34

## 0.10.33

## 0.10.32

## 0.10.31

## 0.10.30

## 0.10.29

## 0.10.28

## 0.10.27

## 0.10.26

## 0.10.25

## 0.10.24

## 0.10.23

## 0.10.22

## 0.10.21

## 0.10.20

## 0.10.19

## 0.10.18

## 0.10.17

## 0.10.16

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.10.15

## 0.10.14

## 0.10.13

## 0.10.12

## 0.10.11

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.10.10

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.10.9

## 0.10.8

## 0.10.7

## 0.10.6

## 0.10.5

## 0.10.4

## 0.10.3

## 0.10.2

## 0.10.1

## 0.10.0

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

## 0.9.20

## 0.9.19

## 0.9.18

## 0.9.17

## 0.9.16

## 0.9.15

## 0.9.14

## 0.9.13

## 0.9.12

## 0.9.11

## 0.9.10

## 0.9.9

### Patch Changes

- [#8873](https://github.com/scalar/scalar/pull/8873): refactor: migrate integrations to client-side rendering package

## 0.9.8

## 0.9.7

## 0.9.6

## 0.9.5

## 0.9.4

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.9.3

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.3**

## 0.9.2

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.2**

## 0.9.1

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.1**

## 0.9.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.4.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.8.48

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.45**

## 0.8.47

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.44**

## 0.8.46

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.43**

## 0.8.45

### Patch Changes

- [#8248](https://github.com/scalar/scalar/pull/8248): fix(express): remove unused `customTheme`

#### Updated Dependencies

- **@scalar/core@0.3.42**

## 0.8.44

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.41**

## 0.8.43

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.40**

## 0.8.42

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.39**

## 0.8.41

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.38**

## 0.8.40

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.37**

## 0.8.39

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.36**

## 0.8.38

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.35**

## 0.8.37

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.34**

## 0.8.36

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.33**

## 0.8.35

### Patch Changes

- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

## 0.8.34

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.32**

## 0.8.33

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.31**

## 0.8.32

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.30**

## 0.8.31

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.29**

## 0.8.30

### Patch Changes

#### Updated Dependencies

- **@scalar/core@0.3.28**

## 0.8.29

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.27

## 0.8.28

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.26

## 0.8.27

### Patch Changes

- Updated dependencies [[`daa5df4`](https://github.com/scalar/scalar/commit/daa5df45386fa2305275fbf0a7bbcede6bcf9edc)]:
  - @scalar/core@0.3.25

## 0.8.26

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.24

## 0.8.25

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.23

## 0.8.24

### Patch Changes

- [#7241](https://github.com/scalar/scalar/pull/7241) [`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d) Thanks [@hanspagel](https://github.com/hanspagel)! - chore: use "current" not "latest" scalar registry url

- Updated dependencies [[`2377b76`](https://github.com/scalar/scalar/commit/2377b76d050f8de70037b17a32d0dd1181d3311d)]:
  - @scalar/core@0.3.22

## 0.8.23

### Patch Changes

- Updated dependencies []:
  - @scalar/core@0.3.21

## 0.8.22

### Patch Changes

- @scalar/core@0.3.20

## 0.8.21

### Patch Changes

- Updated dependencies [1e01464]
  - @scalar/core@0.3.19

## 0.8.20

### Patch Changes

- @scalar/core@0.3.18

## 0.8.19

### Patch Changes

- Updated dependencies [fd2c4ba]
  - @scalar/core@0.3.17

## 0.8.18

### Patch Changes

- @scalar/core@0.3.16

## 0.8.17

### Patch Changes

- @scalar/core@0.3.15

## 0.8.16

### Patch Changes

- @scalar/core@0.3.14

## 0.8.15

### Patch Changes

- 5f022b5: feat: use registry.scalar.com URLs as example
- Updated dependencies [5f022b5]
  - @scalar/core@0.3.13

## 0.8.14

### Patch Changes

- Updated dependencies [7dfbe9e]
  - @scalar/core@0.3.12

## 0.8.13

### Patch Changes

- 7031d9c: fix(api-reference): reference theme and style fixes
  - @scalar/core@0.3.11

## 0.8.12

### Patch Changes

- @scalar/core@0.3.10

## 0.8.11

### Patch Changes

- @scalar/core@0.3.9

## 0.8.10

### Patch Changes

- @scalar/core@0.3.8

## 0.8.9

### Patch Changes

- Updated dependencies [66347d4]
  - @scalar/core@0.3.7

## 0.8.8

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’
- Updated dependencies [2d7f995]
  - @scalar/core@0.3.6

## 0.8.7

### Patch Changes

- @scalar/core@0.3.5

## 0.8.6

### Patch Changes

- @scalar/core@0.3.4

## 0.8.5

### Patch Changes

- 161733e: docs: new README

## 0.8.4

### Patch Changes

- @scalar/core@0.3.3

## 0.8.3

### Patch Changes

- @scalar/core@0.3.2

## 0.8.2

### Patch Changes

- a90046a: chore: move to esbuild for integration packages

## 0.8.1

### Patch Changes

- @scalar/core@0.3.1

## 0.8.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

### Patch Changes

- Updated dependencies [483ca93]
  - @scalar/core@0.3.0

## 0.7.6

### Patch Changes

- @scalar/core@0.2.16

## 0.7.5

### Patch Changes

- @scalar/core@0.2.15

## 0.7.4

### Patch Changes

- 8c7bad8: chore: move build tooling to esbuild
- Updated dependencies [8c7bad8]
  - @scalar/core@0.2.14

## 0.7.3

### Patch Changes

- @scalar/core@0.2.13

## 0.7.2

### Patch Changes

- @scalar/core@0.2.12

## 0.7.1

### Patch Changes

- @scalar/core@0.2.11

## 0.7.0

### Minor Changes

- 98f25a1: chore: upgrade to Express 5

### Patch Changes

- @scalar/core@0.2.10

## 0.6.9

### Patch Changes

- @scalar/core@0.2.9

## 0.6.8

### Patch Changes

- @scalar/core@0.2.8

## 0.6.7

### Patch Changes

- @scalar/core@0.2.7

## 0.6.6

### Patch Changes

- @scalar/core@0.2.6

## 0.6.5

### Patch Changes

- @scalar/core@0.2.5

## 0.6.4

### Patch Changes

- @scalar/core@0.2.4

## 0.6.3

### Patch Changes

- b502cf1: fix(express): restore express middleware return value type
  - @scalar/core@0.2.3

## 0.6.2

### Patch Changes

- Updated dependencies [7a8965c]
  - @scalar/core@0.2.2

## 0.6.1

### Patch Changes

- @scalar/core@0.2.1

## 0.6.0

### Minor Changes

- 01f2610: feat: use new JS API

### Patch Changes

- Updated dependencies [01f2610]
  - @scalar/core@0.2.0

## 0.5.0

### Minor Changes

- 5f9a8a2: feat!: remove the spec prefix, make content and url top-level attributes

### Patch Changes

- @scalar/core@0.1.3

## 0.4.194

### Patch Changes

- @scalar/core@0.1.2

## 0.4.193

### Patch Changes

- @scalar/core@0.1.1

## 0.4.192

### Patch Changes

- bab7990: feat: use new @scalar/core to keep the dependency list short
- Updated dependencies [bab7990]
  - @scalar/core@0.1.0

## 0.4.191

### Patch Changes

- @scalar/api-reference@1.25.129

## 0.4.190

### Patch Changes

- 12f1c67: fix: added types to fastify and express dockerfiles
- 989ad08: fix: include all packages in dockerfile
- Updated dependencies [89d8b75]
- Updated dependencies [479a2ef]
- Updated dependencies [b93b22f]
- Updated dependencies [89d8b75]
  - @scalar/api-reference@1.25.128

## 0.4.189

### Patch Changes

- @scalar/api-reference@1.25.127

## 0.4.188

### Patch Changes

- @scalar/api-reference@1.25.126

## 0.4.187

### Patch Changes

- @scalar/api-reference@1.25.125

## 0.4.186

### Patch Changes

- Updated dependencies [4db5161]
  - @scalar/api-reference@1.25.124
  - @scalar/types@0.0.36

## 0.4.185

### Patch Changes

- 01882e5: fix: cloudbuild not running latest integrations
- 43031e7: feat: new lib/html-rendering in @scalar/api-reference
- Updated dependencies [50388ea]
- Updated dependencies [43031e7]
- Updated dependencies [946a5df]
- Updated dependencies [b22f554]
- Updated dependencies [c10bbf5]
- Updated dependencies [0ba190a]
- Updated dependencies [4f7b767]
- Updated dependencies [78f0cdf]
- Updated dependencies [bd70ab6]
- Updated dependencies [577602f]
- Updated dependencies [875ee2c]
- Updated dependencies [cf14cbb]
- Updated dependencies [e55bfd2]
  - @scalar/api-reference@1.25.123
  - @scalar/types@0.0.35

## 0.4.184

### Patch Changes

- @scalar/types@0.0.34

## 0.4.183

### Patch Changes

- ac49fdb: fix: package.json points to cjs file

## 0.4.182

### Patch Changes

- fa6afe8: chore: code formatting
- d6d50e8: feat: render embedded content only once
- 1223c1f: chore: code style
- Updated dependencies [54fdfcb]
- Updated dependencies [fa6afe8]
  - @scalar/types@0.0.33

## 0.4.181

### Patch Changes

- Updated dependencies [f500435]
- Updated dependencies [b5727ef]
- Updated dependencies [34e6f52]
- Updated dependencies [f2b082a]
  - @scalar/types@0.0.32

## 0.4.180

### Patch Changes

- Updated dependencies [a30e7cc]
  - @scalar/types@0.0.31

## 0.4.179

### Patch Changes

- @scalar/types@0.0.30

## 0.4.178

### Patch Changes

- Updated dependencies [be34e7d]
  - @scalar/types@0.0.29

## 0.4.177

### Patch Changes

- Updated dependencies [702c386]
- Updated dependencies [f1f39b0]
  - @scalar/types@0.0.28

## 0.4.176

### Patch Changes

- 0261b6f: chore: move to new integrations/ folder

## 0.4.175

### Patch Changes

- Updated dependencies [b552db5]
  - @scalar/types@0.0.27

## 0.4.174

### Patch Changes

- Updated dependencies [60cd6f1]
- Updated dependencies [60cd6f1]
  - @scalar/types@0.0.26

## 0.4.173

### Patch Changes

- Updated dependencies [c263aaf]
  - @scalar/types@0.0.25

## 0.4.172

### Patch Changes

- Updated dependencies [fbef0c3]
  - @scalar/types@0.0.24

## 0.4.171

### Patch Changes

- Updated dependencies [c2f5f08]
  - @scalar/types@0.0.23

## 0.4.170

### Patch Changes

- Updated dependencies [baaad1c]
- Updated dependencies [c984ac8]
  - @scalar/types@0.0.22

## 0.4.169

### Patch Changes

- Updated dependencies [9d23f95]
  - @scalar/types@0.0.21

## 0.4.168

### Patch Changes

- Updated dependencies [f67c3bc]
  - @scalar/types@0.0.20

## 0.4.167

### Patch Changes

- @scalar/types@0.0.19

## 0.4.166

### Patch Changes

- fb798c8: chore: make OpenAPI document URLs the default, deprecated `content`
- Updated dependencies [fb798c8]
  - @scalar/types@0.0.18

## 0.4.165

### Patch Changes

- @scalar/types@0.0.17

## 0.4.164

### Patch Changes

- dbbe38f: feat: add framework identifier for debugging purposes
- Updated dependencies [dbbe38f]
  - @scalar/types@0.0.16

## 0.4.163

### Patch Changes

- @scalar/types@0.0.15

## 0.4.162

### Patch Changes

- Updated dependencies [e911047]
  - @scalar/types@0.0.14

## 0.4.161

### Patch Changes

- Updated dependencies [9dc2ab7]
  - @scalar/types@0.0.13

## 0.4.160

### Patch Changes

- Updated dependencies [8f12149]
  - @scalar/types@0.0.12

## 0.4.159

### Patch Changes

- Updated dependencies [f961940]
  - @scalar/types@0.0.11

## 0.4.158

### Patch Changes

- @scalar/types@0.0.10

## 0.4.157

### Patch Changes

- 70b318e: chore: move `express` and `@scalar/api-reference` to `devDependencies`

## 0.4.156

### Patch Changes

- @scalar/api-reference@1.25.17

## 0.4.155

### Patch Changes

- @scalar/api-reference@1.25.16

## 0.4.154

### Patch Changes

- Updated dependencies [c1d39c5]
  - @scalar/api-reference@1.25.15

## 0.4.153

### Patch Changes

- @scalar/api-reference@1.25.14

## 0.4.152

### Patch Changes

- Updated dependencies [9486091]
  - @scalar/api-reference@1.25.13

## 0.4.151

### Patch Changes

- Updated dependencies [099233d]
- Updated dependencies [9d88423]
- Updated dependencies [e15b021]
  - @scalar/api-reference@1.25.12

## 0.4.150

### Patch Changes

- Updated dependencies [e6cc267]
- Updated dependencies [0fc3460]
- Updated dependencies [dc9aff2]
  - @scalar/api-reference@1.25.11

## 0.4.149

### Patch Changes

- Updated dependencies [f8920be]
- Updated dependencies [a07cfc8]
- Updated dependencies [1e41dfe]
- Updated dependencies [7d988b6]
- Updated dependencies [023ca15]
- Updated dependencies [85872b6]
- Updated dependencies [ad89ca3]
  - @scalar/api-reference@1.25.10

## 0.4.148

### Patch Changes

- Updated dependencies [f931ac7]
- Updated dependencies [ae421ea]
- Updated dependencies [8ac7d00]
  - @scalar/api-reference@1.25.9

## 0.4.147

### Patch Changes

- Updated dependencies [7595fc5]
- Updated dependencies [18744d4]
- Updated dependencies [e67f5a8]
- Updated dependencies [725dfa0]
- Updated dependencies [fdd6d16]
  - @scalar/api-reference@1.25.8

## 0.4.146

### Patch Changes

- Updated dependencies [f8f8787]
  - @scalar/api-reference@1.25.7

## 0.4.145

### Patch Changes

- Updated dependencies [5138b03]
  - @scalar/api-reference@1.25.6

## 0.4.144

### Patch Changes

- @scalar/api-reference@1.25.5

## 0.4.143

### Patch Changes

- Updated dependencies [abb8ddd]
  - @scalar/api-reference@1.25.4

## 0.4.142

### Patch Changes

- @scalar/api-reference@1.25.3

## 0.4.141

### Patch Changes

- @scalar/api-reference@1.25.2

## 0.4.140

### Patch Changes

- @scalar/api-reference@1.25.1

## 0.4.139

### Patch Changes

- Updated dependencies [78db8f5]
  - @scalar/api-reference@1.25.0

## 0.4.138

### Patch Changes

- @scalar/api-reference@1.24.77

## 0.4.137

### Patch Changes

- Updated dependencies [48693d7]
- Updated dependencies [a9f3005]
  - @scalar/api-reference@1.24.76

## 0.4.136

### Patch Changes

- Updated dependencies [c220358]
- Updated dependencies [ee0c360]
  - @scalar/api-reference@1.24.75

## 0.4.135

### Patch Changes

- Updated dependencies [476f3e7]
- Updated dependencies [c450bb3]
- Updated dependencies [8411bb1]
  - @scalar/api-reference@1.24.74

## 0.4.134

### Patch Changes

- Updated dependencies [58e5912]
  - @scalar/api-reference@1.24.73

## 0.4.133

### Patch Changes

- Updated dependencies [55a3265]
  - @scalar/api-reference@1.24.72

## 0.4.132

### Patch Changes

- Updated dependencies [2f6180a]
- Updated dependencies [17e06de]
  - @scalar/api-reference@1.24.71

## 0.4.131

### Patch Changes

- Updated dependencies [9df93c1]
  - @scalar/api-reference@1.24.70

## 0.4.130

### Patch Changes

- Updated dependencies [9cc6311]
  - @scalar/api-reference@1.24.69

## 0.4.129

### Patch Changes

- @scalar/api-reference@1.24.68

## 0.4.128

### Patch Changes

- @scalar/api-reference@1.24.67

## 0.4.127

### Patch Changes

- @scalar/api-reference@1.24.66

## 0.4.126

### Patch Changes

- @scalar/api-reference@1.24.65

## 0.4.125

### Patch Changes

- @scalar/api-reference@1.24.64

## 0.4.124

### Patch Changes

- @scalar/api-reference@1.24.63

## 0.4.123

### Patch Changes

- @scalar/api-reference@1.24.62

## 0.4.122

### Patch Changes

- @scalar/api-reference@1.24.61

## 0.4.121

### Patch Changes

- @scalar/api-reference@1.24.60

## 0.4.120

### Patch Changes

- @scalar/api-reference@1.24.59

## 0.4.119

### Patch Changes

- Updated dependencies [81b330e]
- Updated dependencies [201b661]
- Updated dependencies [0bea5b6]
  - @scalar/api-reference@1.24.58

## 0.4.118

### Patch Changes

- @scalar/api-reference@1.24.57

## 0.4.117

### Patch Changes

- Updated dependencies [240a618]
  - @scalar/api-reference@1.24.56

## 0.4.116

### Patch Changes

- Updated dependencies [05c1360]
  - @scalar/api-reference@1.24.55

## 0.4.115

### Patch Changes

- @scalar/api-reference@1.24.54

## 0.4.114

### Patch Changes

- @scalar/api-reference@1.24.53

## 0.4.113

### Patch Changes

- Updated dependencies [5ebcee3]
  - @scalar/api-reference@1.24.52

## 0.4.112

### Patch Changes

- Updated dependencies [401446c]
  - @scalar/api-reference@1.24.51

## 0.4.111

### Patch Changes

- @scalar/api-reference@1.24.50

## 0.4.110

### Patch Changes

- Updated dependencies [d894fb7]
- Updated dependencies [cf92fab]
  - @scalar/api-reference@1.24.49

## 0.4.109

### Patch Changes

- Updated dependencies [7076725]
  - @scalar/api-reference@1.24.48

## 0.4.108

### Patch Changes

- Updated dependencies [c144aea]
- Updated dependencies [5271732]
- Updated dependencies [af5b342]
  - @scalar/api-reference@1.24.47

## 0.4.107

### Patch Changes

- @scalar/api-reference@1.24.46

## 0.4.106

### Patch Changes

- @scalar/api-reference@1.24.45

## 0.4.105

### Patch Changes

- @scalar/api-reference@1.24.44

## 0.4.104

### Patch Changes

- Updated dependencies [3f579d8]
  - @scalar/api-reference@1.24.43

## 0.4.103

### Patch Changes

- Updated dependencies [274af41]
  - @scalar/api-reference@1.24.42

## 0.4.102

### Patch Changes

- @scalar/api-reference@1.24.41

## 0.4.101

### Patch Changes

- Updated dependencies [e285a6b]
- Updated dependencies [4023d52]
- Updated dependencies [2f10a39]
- Updated dependencies [c2ac68a]
- Updated dependencies [fc096b6]
- Updated dependencies [1961751]
  - @scalar/api-reference@1.24.40

## 0.4.100

### Patch Changes

- Updated dependencies [0ac627d]
- Updated dependencies [9840fdd]
  - @scalar/api-reference@1.24.39

## 0.4.99

### Patch Changes

- @scalar/api-reference@1.24.38

## 0.4.98

### Patch Changes

- Updated dependencies [e649da6]
  - @scalar/api-reference@1.24.37

## 0.4.97

### Patch Changes

- @scalar/api-reference@1.24.36

## 0.4.96

### Patch Changes

- Updated dependencies [0a33194]
  - @scalar/api-reference@1.24.35

## 0.4.95

### Patch Changes

- @scalar/api-reference@1.24.34

## 0.4.94

### Patch Changes

- @scalar/api-reference@1.24.33

## 0.4.93

### Patch Changes

- @scalar/api-reference@1.24.32

## 0.4.92

### Patch Changes

- Updated dependencies [7662097]
- Updated dependencies [f8982ed]
  - @scalar/api-reference@1.24.31

## 0.4.91

### Patch Changes

- Updated dependencies [b4d6d4a]
  - @scalar/api-reference@1.24.30

## 0.4.90

### Patch Changes

- Updated dependencies [ebf1ee9]
- Updated dependencies [613def2]
  - @scalar/api-reference@1.24.29

## 0.4.89

### Patch Changes

- @scalar/api-reference@1.24.28

## 0.4.88

### Patch Changes

- @scalar/api-reference@1.24.27

## 0.4.87

### Patch Changes

- @scalar/api-reference@1.24.26

## 0.4.86

### Patch Changes

- Updated dependencies [429e928]
  - @scalar/api-reference@1.24.25

## 0.4.85

### Patch Changes

- Updated dependencies [bbbabe6]
  - @scalar/api-reference@1.24.24

## 0.4.84

### Patch Changes

- Updated dependencies [b87617c]
- Updated dependencies [975e555]
- Updated dependencies [646dab2]
- Updated dependencies [7f4d22e]
- Updated dependencies [a32f137]
  - @scalar/api-reference@1.24.23

## 0.4.83

### Patch Changes

- @scalar/api-reference@1.24.22

## 0.4.82

### Patch Changes

- Updated dependencies [cefe804]
- Updated dependencies [4861362]
- Updated dependencies [cefe804]
- Updated dependencies [4126c40]
  - @scalar/api-reference@1.24.21

## 0.4.81

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5
- Updated dependencies [94e68ab]
  - @scalar/api-reference@1.24.20

## 0.4.80

### Patch Changes

- Updated dependencies [b981770]
- Updated dependencies [89afbcf]
- Updated dependencies [06471ed]
- Updated dependencies [06471ed]
  - @scalar/api-reference@1.24.19

## 0.4.79

### Patch Changes

- @scalar/api-reference@1.24.18

## 0.4.78

### Patch Changes

- @scalar/api-reference@1.24.17

## 0.4.77

### Patch Changes

- 1267f1c: feat: add content-type text/html to the HTML response
- Updated dependencies [716811f]
- Updated dependencies [5812c2f]
- Updated dependencies [ee5fdee]
  - @scalar/api-reference@1.24.16

## 0.4.76

### Patch Changes

- Updated dependencies [d7a011a]
- Updated dependencies [40d7c3d]
  - @scalar/api-reference@1.24.15

## 0.4.75

### Patch Changes

- Updated dependencies [fb9baa5]
  - @scalar/api-reference@1.24.14

## 0.4.74

### Patch Changes

- Updated dependencies [5e92eab]
  - @scalar/api-reference@1.24.13

## 0.4.73

### Patch Changes

- Updated dependencies [bcbcfc5]
  - @scalar/api-reference@1.24.12

## 0.4.72

### Patch Changes

- Updated dependencies [f03b626]
  - @scalar/api-reference@1.24.11

## 0.4.71

### Patch Changes

- Updated dependencies [d982f18]
  - @scalar/api-reference@1.24.10

## 0.4.70

### Patch Changes

- @scalar/api-reference@1.24.9

## 0.4.69

### Patch Changes

- @scalar/api-reference@1.24.8

## 0.4.68

### Patch Changes

- Updated dependencies [43f0d4b]
  - @scalar/api-reference@1.24.7

## 0.4.67

### Patch Changes

- a2cb3c3: Migrate away from unintended peer dependencies
- Updated dependencies [a2cb3c3]
  - @scalar/api-reference@1.24.6

## 0.4.66

### Patch Changes

- Updated dependencies [ee584b9]
  - @scalar/api-reference@1.24.5

## 0.4.65

### Patch Changes

- @scalar/api-reference@1.24.4

## 0.4.64

### Patch Changes

- e0fc110: chore: patch bump all package
- Updated dependencies [e0fc110]
- Updated dependencies [f0acc89]
  - @scalar/api-reference@1.24.3

## 0.4.63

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

## 0.4.62

### Patch Changes

- @scalar/api-reference@1.23.5

## 0.4.61

### Patch Changes

- @scalar/api-reference@1.23.4

## 0.4.60

### Patch Changes

- Updated dependencies [c951512]
  - @scalar/api-reference@1.23.3

## 0.4.59

### Patch Changes

- Updated dependencies [3619881]
  - @scalar/api-reference@1.23.2

## 0.4.58

### Patch Changes

- Updated dependencies [7d21723]
  - @scalar/api-reference@1.23.1

## 0.4.57

### Patch Changes

- Updated dependencies [7d3bc16]
- Updated dependencies [7d3bc16]
  - @scalar/api-reference@1.23.0

## 0.4.56

### Patch Changes

- Updated dependencies [6c870da]
  - @scalar/api-reference@1.22.56

## 0.4.55

### Patch Changes

- @scalar/api-reference@1.22.55

## 0.4.54

### Patch Changes

- Updated dependencies [cc5402c]
- Updated dependencies [b3a46c7]
  - @scalar/api-reference@1.22.54

## 0.4.53

### Patch Changes

- Updated dependencies [5a9c298]
- Updated dependencies [cad7eef]
  - @scalar/api-reference@1.22.53

## 0.4.52

### Patch Changes

- Updated dependencies [4bc33db]
- Updated dependencies [30953fa]
  - @scalar/api-reference@1.22.52

## 0.4.51

### Patch Changes

- Updated dependencies [6ccdd5c]
- Updated dependencies [4d01a2a]
  - @scalar/api-reference@1.22.51

## 0.4.50

### Patch Changes

- @scalar/api-reference@1.22.50

## 0.4.49

### Patch Changes

- @scalar/api-reference@1.22.49

## 0.4.48

### Patch Changes

- Updated dependencies [37471ee]
  - @scalar/api-reference@1.22.48

## 0.4.47

### Patch Changes

- Updated dependencies [4b78b40]
- Updated dependencies [8865d12]
  - @scalar/api-reference@1.22.47

## 0.4.46

### Patch Changes

- Updated dependencies [594ac4e]
  - @scalar/api-reference@1.22.46

## 0.4.45

### Patch Changes

- Updated dependencies [5aa656f]
  - @scalar/api-reference@1.22.45

## 0.4.44

### Patch Changes

- Updated dependencies [496bca4]
- Updated dependencies [f677ff5]
- Updated dependencies [28c8dc5]
  - @scalar/api-reference@1.22.44

## 0.4.43

### Patch Changes

- @scalar/api-reference@1.22.43

## 0.4.42

### Patch Changes

- Updated dependencies [a1cbb21]
  - @scalar/api-reference@1.22.42

## 0.4.41

### Patch Changes

- Updated dependencies [1ce9661]
  - @scalar/api-reference@1.22.41

## 0.4.40

### Patch Changes

- @scalar/api-reference@1.22.40

## 0.4.39

### Patch Changes

- Updated dependencies [1305f28]
- Updated dependencies [4ba9fed]
- Updated dependencies [bf35da5]
- Updated dependencies [ab5d017]
- Updated dependencies [484bd33]
- Updated dependencies [bf35da5]
  - @scalar/api-reference@1.22.39

## 0.4.38

### Patch Changes

- Updated dependencies [64cc35f]
  - @scalar/api-reference@1.22.38

## 0.4.37

### Patch Changes

- Updated dependencies [e3a72bb]
  - @scalar/api-reference@1.22.37

## 0.4.36

### Patch Changes

- Updated dependencies [79e3caa]
- Updated dependencies [5d0e06c]
- Updated dependencies [c6ee654]
  - @scalar/api-reference@1.22.36

## 0.4.35

### Patch Changes

- @scalar/api-reference@1.22.35

## 0.4.34

### Patch Changes

- Updated dependencies [15625a2]
  - @scalar/api-reference@1.22.34

## 0.4.33

### Patch Changes

- @scalar/api-reference@1.22.33

## 0.4.32

### Patch Changes

- @scalar/api-reference@1.22.32

## 0.4.31

### Patch Changes

- Updated dependencies [3748dc5]
  - @scalar/api-reference@1.22.31

## 0.4.30

### Patch Changes

- Updated dependencies [36819a2]
  - @scalar/api-reference@1.22.30

## 0.4.29

### Patch Changes

- @scalar/api-reference@1.22.29

## 0.4.28

### Patch Changes

- Updated dependencies [192f348]
  - @scalar/api-reference@1.22.28

## 0.4.27

### Patch Changes

- Updated dependencies [ce44360]
- Updated dependencies [7622134]
  - @scalar/api-reference@1.22.27

## 0.4.26

### Patch Changes

- Updated dependencies [26d9146]
  - @scalar/api-reference@1.22.26

## 0.4.25

### Patch Changes

- Updated dependencies [5b24896]
- Updated dependencies [64024a5]
- Updated dependencies [36e1e66]
- Updated dependencies [2e7b074]
- Updated dependencies [298735f]
  - @scalar/api-reference@1.22.25

## 0.4.24

### Patch Changes

- 45dc04b: fix: can’t release packages
- Updated dependencies [9ba838b]
- Updated dependencies [45dc04b]
  - @scalar/api-reference@1.22.24

## 0.4.23

### Patch Changes

- 05e2e27: chore: add provenance statement
- Updated dependencies [05e2e27]
  - @scalar/api-reference@1.22.23

## 0.4.22

### Patch Changes

- Updated dependencies [f1bf5bc]
- Updated dependencies [085a0c2]
  - @scalar/api-reference@1.22.22

## 0.4.21

### Patch Changes

- Updated dependencies [07211ad]
- Updated dependencies [801ad65]
- Updated dependencies [d4fa19b]
- Updated dependencies [b234d1d]
  - @scalar/api-reference@1.22.21

## 0.4.20

### Patch Changes

- 9201802: chore: update example page title
- Updated dependencies [a8c3045]
- Updated dependencies [1324378]
- Updated dependencies [9201802]
  - @scalar/api-reference@1.22.20

## 0.4.19

### Patch Changes

- @scalar/api-reference@1.22.19

## 0.4.18

### Patch Changes

- Updated dependencies [45dccb0]
- Updated dependencies [abff1f4]
  - @scalar/api-reference@1.22.18

## 0.4.17

### Patch Changes

- Updated dependencies [b42479c]
- Updated dependencies [4c38ac1]
  - @scalar/api-reference@1.22.17

## 0.4.16

### Patch Changes

- Updated dependencies [7e1d318]
  - @scalar/api-reference@1.22.16

## 0.4.15

### Patch Changes

- Updated dependencies [fc2c90f]
  - @scalar/api-reference@1.22.15

## 0.4.14

### Patch Changes

- Updated dependencies [b8e3f09]
  - @scalar/api-reference@1.22.14

## 0.4.13

### Patch Changes

- Updated dependencies [c05c90e]
- Updated dependencies [2700c5c]
  - @scalar/api-reference@1.22.13

## 0.4.12

### Patch Changes

- Updated dependencies [55398db]
  - @scalar/api-reference@1.22.12

## 0.4.11

### Patch Changes

- Updated dependencies [b24b455]
- Updated dependencies [43e1217]
  - @scalar/api-reference@1.22.11

## 0.4.10

### Patch Changes

- @scalar/api-reference@1.22.10

## 0.4.9

### Patch Changes

- Updated dependencies [6f68b40]
- Updated dependencies [4d31b19]
  - @scalar/api-reference@1.22.9

## 0.4.8

### Patch Changes

- Updated dependencies [24662c3]
  - @scalar/api-reference@1.22.8

## 0.4.7

### Patch Changes

- Updated dependencies [c408cf5]
  - @scalar/api-reference@1.22.7

## 0.4.6

### Patch Changes

- Updated dependencies [cf12a95]
- Updated dependencies [7b37c63]
  - @scalar/api-reference@1.22.6

## 0.4.5

### Patch Changes

- Updated dependencies [d03ab0f]
  - @scalar/api-reference@1.22.5

## 0.4.4

### Patch Changes

- Updated dependencies [adc0693]
  - @scalar/api-reference@1.22.4

## 0.4.3

### Patch Changes

- 85a0074: fix: hotfix integration fonts
  - @scalar/api-reference@1.22.3

## 0.4.2

### Patch Changes

- @scalar/api-reference@1.22.2

## 0.4.1

### Patch Changes

- Updated dependencies [8dc1640]
  - @scalar/api-reference@1.22.1

## 0.4.0

### Minor Changes

- 0e64a36: refactor: rename all --theme-_ variables to --scalar-_

### Patch Changes

- 22f2858: chore: ran syncpack to update packages
- Updated dependencies [22f2858]
- Updated dependencies [ced76e5]
- Updated dependencies [0e64a36]
- Updated dependencies [3afec45]
  - @scalar/api-reference@1.22.0

## 0.3.41

### Patch Changes

- Updated dependencies [851017a]
  - @scalar/api-reference@1.21.2

## 0.3.40

### Patch Changes

- Updated dependencies [b4abb34]
  - @scalar/api-reference@1.21.1

## 0.3.39

### Patch Changes

- Updated dependencies [51d4997]
  - @scalar/api-reference@1.20.32

## 0.3.38

### Patch Changes

- Updated dependencies [b903a2f]
  - @scalar/api-reference@1.20.31

## 0.3.37

### Patch Changes

- Updated dependencies [deabe4c]
- Updated dependencies [3ba9774]
- Updated dependencies [a14fc32]
- Updated dependencies [3d4d83e]
  - @scalar/api-reference@1.20.30

## 0.3.36

### Patch Changes

- @scalar/api-reference@1.20.29

## 0.3.35

### Patch Changes

- Updated dependencies [622f31b]
- Updated dependencies [f2c2ce8]
  - @scalar/api-reference@1.20.28

## 0.3.34

### Patch Changes

- Updated dependencies [605f522]
  - @scalar/api-reference@1.20.27

## 0.3.33

### Patch Changes

- Updated dependencies [050410a]
  - @scalar/api-reference@1.20.26

## 0.3.32

### Patch Changes

- Updated dependencies [1504d3b]
  - @scalar/api-reference@1.20.25

## 0.3.31

### Patch Changes

- Updated dependencies [ab58747]
  - @scalar/api-reference@1.20.24

## 0.3.30

### Patch Changes

- @scalar/api-reference@1.20.23

## 0.3.29

### Patch Changes

- Updated dependencies [4089634]
  - @scalar/api-reference@1.20.22

## 0.3.28

### Patch Changes

- @scalar/api-reference@1.20.21

## 0.3.27

### Patch Changes

- @scalar/api-reference@1.20.20

## 0.3.26

### Patch Changes

- Updated dependencies [c99f6ff]
  - @scalar/api-reference@1.20.18

## 0.3.25

### Patch Changes

- Updated dependencies [5b4c8a5]
  - @scalar/api-reference@1.20.17

## 0.3.24

### Patch Changes

- Updated dependencies [5232eab]
  - @scalar/api-reference@1.20.16

## 0.3.23

### Patch Changes

- Updated dependencies [8f03345]
  - @scalar/api-reference@1.20.15

## 0.3.22

### Patch Changes

- Updated dependencies [78f2ab3]
  - @scalar/api-reference@1.20.14

## 0.3.21

### Patch Changes

- Updated dependencies [8b0691b]
  - @scalar/api-reference@1.20.13

## 0.3.20

### Patch Changes

- Updated dependencies [999dfc9]
  - @scalar/api-reference@1.20.12

## 0.3.19

### Patch Changes

- Updated dependencies [d70bda7]
  - @scalar/api-reference@1.20.11

## 0.3.18

### Patch Changes

- Updated dependencies [ae193a8]
- Updated dependencies [bec8e52]
  - @scalar/api-reference@1.20.10

## 0.3.17

### Patch Changes

- Updated dependencies [5260d07]
- Updated dependencies [f861efa]
  - @scalar/api-reference@1.20.9

## 0.3.16

### Patch Changes

- @scalar/api-reference@1.20.8

## 0.3.15

### Patch Changes

- Updated dependencies [1e658b0]
- Updated dependencies [06c57ca]
  - @scalar/api-reference@1.20.7

## 0.3.14

### Patch Changes

- @scalar/api-reference@1.20.6

## 0.3.13

### Patch Changes

- Updated dependencies [0c5e22c]
  - @scalar/api-reference@1.20.5

## 0.3.12

### Patch Changes

- @scalar/api-reference@1.20.4

## 0.3.11

### Patch Changes

- Updated dependencies [61a97e2]
  - @scalar/api-reference@1.20.3

## 0.3.10

### Patch Changes

- Updated dependencies [9fe930c]
  - @scalar/api-reference@1.20.2

## 0.3.9

### Patch Changes

- Updated dependencies [4b5a136]
- Updated dependencies [1fb2eac]
- Updated dependencies [01476a9]
- Updated dependencies [083e0a1]
  - @scalar/api-reference@1.20.1

## 0.3.8

### Patch Changes

- Updated dependencies [6dc67c1]
- Updated dependencies [c4500f6]
- Updated dependencies [41f0d86]
- Updated dependencies [31aae5e]
  - @scalar/api-reference@1.20.0

## 0.3.7

### Patch Changes

- Updated dependencies [63deb4f]
  - @scalar/api-reference@1.19.7

## 0.3.6

### Patch Changes

- Updated dependencies [e2491c1]
  - @scalar/api-reference@1.19.6

## 0.3.5

### Patch Changes

- 00abdc5: chore: remove body margin reset everywhere, it’s not needed anymore
- e520363: feat: added oauth2 implicit login flow
- Updated dependencies [00abdc5]
- Updated dependencies [e520363]
  - @scalar/api-reference@1.19.5

## 0.3.4

### Patch Changes

- Updated dependencies [c987a90]
  - @scalar/api-reference@1.19.4

## 0.3.3

### Patch Changes

- Updated dependencies [fc3f821]
- Updated dependencies [21195b7]
- Updated dependencies [68cda2b]
  - @scalar/api-reference@1.19.3

## 0.3.2

### Patch Changes

- @scalar/api-reference@1.19.2

## 0.3.1

### Patch Changes

- Updated dependencies [148966b]
  - @scalar/api-reference@1.19.1

## 0.3.0

### Minor Changes

- 7fb8273: Migrate to @scalar/openapi-parser

### Patch Changes

- Updated dependencies [7b31aa3]
- Updated dependencies [6036d25]
- Updated dependencies [53eaa1e]
- Updated dependencies [7fb8273]
  - @scalar/api-reference@1.19.0

## 0.2.75

### Patch Changes

- cecf074: Migrate to oas utils for basic spec operations
- Updated dependencies [cecf074]
  - @scalar/api-reference@1.18.7

## 0.2.74

### Patch Changes

- Updated dependencies [c1410e7]
  - @scalar/api-reference@1.18.6

## 0.2.73

### Patch Changes

- 5cf4afa: style: replace resize observer with css container queries
- Updated dependencies [5cf4afa]
  - @scalar/api-reference@1.18.5

## 0.2.72

### Patch Changes

- Updated dependencies [b0bd55d]
  - @scalar/api-reference@1.18.4

## 0.2.71

### Patch Changes

- Updated dependencies [5ffe3b6]
- Updated dependencies [bc9f965]
  - @scalar/api-reference@1.18.3

## 0.2.70

### Patch Changes

- ddc9b17: fix: re-added moving the components css into js so importing the css file is no longer needed
- ef3a015: chore: update to typescript 5.4
- Updated dependencies [ddc9b17]
- Updated dependencies [775646a]
- Updated dependencies [ef3a015]
  - @scalar/api-reference@1.18.2

## 0.2.69

### Patch Changes

- @scalar/api-reference@1.18.1

## 0.2.68

### Patch Changes

- Updated dependencies [ad2b95a]
- Updated dependencies [ad2b95a]
  - @scalar/api-reference@1.18.0

## 0.2.67

### Patch Changes

- Updated dependencies [f39516c]
- Updated dependencies [8b2558a]
- Updated dependencies [ad80db9]
- Updated dependencies [2e9218f]
  - @scalar/api-reference@1.17.16

## 0.2.66

### Patch Changes

- Updated dependencies [3b672cc]
- Updated dependencies [0f76d3d]
  - @scalar/api-reference@1.17.15

## 0.2.65

### Patch Changes

- Updated dependencies [fd0af3c]
  - @scalar/api-reference@1.17.14

## 0.2.64

### Patch Changes

- Updated dependencies [5bf377e]
- Updated dependencies [c5e8b13]
  - @scalar/api-reference@1.17.13

## 0.2.63

### Patch Changes

- Updated dependencies [e0eacb2]
- Updated dependencies [db7762c]
- Updated dependencies [5bc2ebf]
  - @scalar/api-reference@1.17.12

## 0.2.62

### Patch Changes

- @scalar/api-reference@1.17.11

## 0.2.61

### Patch Changes

- Updated dependencies [d8d8341]
  - @scalar/api-reference@1.17.10

## 0.2.60

### Patch Changes

- Updated dependencies [6857b8d]
  - @scalar/api-reference@1.17.9

## 0.2.59

### Patch Changes

- @scalar/api-reference@1.17.8

## 0.2.58

### Patch Changes

- d2728c8: fix: theme fixes
- Updated dependencies [55b9633]
- Updated dependencies [c103201]
- Updated dependencies [31d12a7]
- Updated dependencies [36630da]
  - @scalar/api-reference@1.17.7

## 0.2.57

### Patch Changes

- Updated dependencies [b9523b7]
  - @scalar/api-reference@1.17.4

## 0.2.56

### Patch Changes

- 1669b27: chore: update dependencies
- Updated dependencies [1669b27]
- Updated dependencies [d96253a]
- Updated dependencies [1669b27]
- Updated dependencies [9d43b0a]
- Updated dependencies [a64c389]
- Updated dependencies [7ea052b]
  - @scalar/api-reference@1.17.3

## 0.2.55

### Patch Changes

- c6b95ca: chore: upgrade from Vite 4 to Vite 5
- Updated dependencies [0133f86]
- Updated dependencies [c6b95ca]
  - @scalar/api-reference@1.17.2

## 0.2.54

### Patch Changes

- @scalar/api-reference@1.17.1

## 0.2.53

### Patch Changes

- Updated dependencies [cd3068a]
  - @scalar/api-reference@1.17.0

## 0.2.52

### Patch Changes

- Updated dependencies [9f5fdf5]
- Updated dependencies [5b3f7d9]
  - @scalar/api-reference@1.16.3

## 0.2.51

### Patch Changes

- Updated dependencies [4fb6af9]
- Updated dependencies [dc7b97c]
  - @scalar/api-reference@1.16.2

## 0.2.50

### Patch Changes

- Updated dependencies [997568b]
  - @scalar/api-reference@1.16.1

## 0.2.49

### Patch Changes

- 92a8b9f: chore: update dependencies
- Updated dependencies [e0faebb]
- Updated dependencies [92a8b9f]
- Updated dependencies [230f9fb]
- Updated dependencies [77c62d3]
  - @scalar/api-reference@1.16.0

## 0.2.48

### Patch Changes

- Updated dependencies [27a9e708]
  - @scalar/api-reference@1.15.6

## 0.2.47

### Patch Changes

- @scalar/api-reference@1.15.5

## 0.2.46

### Patch Changes

- Updated dependencies [15738a16]
  - @scalar/api-reference@1.15.4

## 0.2.45

### Patch Changes

- @scalar/api-reference@1.15.3

## 0.2.44

### Patch Changes

- @scalar/api-reference@1.15.2

## 0.2.43

### Patch Changes

- @scalar/api-reference@1.15.1

## 0.2.42

### Patch Changes

- Updated dependencies [612431b4]
- Updated dependencies [26340b12]
  - @scalar/api-reference@1.15.0

## 0.2.41

### Patch Changes

- Updated dependencies [a963f10e]
- Updated dependencies [4db085f4]
- Updated dependencies [d1c085a0]
  - @scalar/api-reference@1.14.10

## 0.2.40

### Patch Changes

- Updated dependencies [2f7ce4d8]
  - @scalar/api-reference@1.14.9

## 0.2.39

### Patch Changes

- Updated dependencies [d7dbba87]
  - @scalar/api-reference@1.14.8

## 0.2.38

### Patch Changes

- Updated dependencies [ba5b70ce]
  - @scalar/api-reference@1.14.7

## 0.2.37

### Patch Changes

- Updated dependencies [04c0bd9b]
- Updated dependencies [569c104f]
  - @scalar/api-reference@1.14.6

## 0.2.36

### Patch Changes

- 6da73708: feat: handle application/zip responses in the API client
- Updated dependencies [6da73708]
  - @scalar/api-reference@1.14.5

## 0.2.35

### Patch Changes

- @scalar/api-reference@1.14.4

## 0.2.34

### Patch Changes

- Updated dependencies [e9eefff4]
  - @scalar/api-reference@1.14.3

## 0.2.33

### Patch Changes

- Updated dependencies [6caef07c]
  - @scalar/api-reference@1.14.2

## 0.2.32

### Patch Changes

- Updated dependencies [eb4faf8c]
  - @scalar/api-reference@1.14.1

## 0.2.31

### Patch Changes

- Updated dependencies [a244b049]
  - @scalar/api-reference@1.14.0

## 0.2.30

### Patch Changes

- Updated dependencies [3d712d74]
  - @scalar/api-reference@1.13.19

## 0.2.29

### Patch Changes

- b4f66f0b: fix: example spec not loading on mobile
- Updated dependencies [b4f66f0b]
  - @scalar/api-reference@1.13.18

## 0.2.28

### Patch Changes

- Updated dependencies [8ffea2ae]
- Updated dependencies [e073b015]
  - @scalar/api-reference@1.13.17

## 0.2.27

### Patch Changes

- Updated dependencies [fcb2b75b]
- Updated dependencies [8e7fcfa0]
  - @scalar/api-reference@1.13.16

## 0.2.26

### Patch Changes

- Updated dependencies [706b29f2]
- Updated dependencies [d8fc0544]
- Updated dependencies [55e74b08]
- Updated dependencies [8573da8d]
  - @scalar/api-reference@1.13.15

## 0.2.25

### Patch Changes

- Updated dependencies [455deefe]
- Updated dependencies [75e1cdf8]
  - @scalar/api-reference@1.13.14

## 0.2.24

### Patch Changes

- 7e0ca478: fix: Restoring missing forward slash between URL and API routes
- Updated dependencies [7e0ca478]
- Updated dependencies [9ca25eda]
- Updated dependencies [e5354121]
  - @scalar/api-reference@1.13.13

## 0.2.23

### Patch Changes

- Updated dependencies [2c7e0b5c]
- Updated dependencies [c3186f9e]
  - @scalar/api-reference@1.13.12

## 0.2.22

### Patch Changes

- Updated dependencies [57f899f2]
- Updated dependencies [cb4093f2]
  - @scalar/api-reference@1.13.11

## 0.2.21

### Patch Changes

- 81543f42: chore: add support for Node 18
- Updated dependencies [c9abbbc0]
- Updated dependencies [81543f42]
- Updated dependencies [cca668a2]
  - @scalar/api-reference@1.13.10

## 0.2.20

### Patch Changes

- Updated dependencies [cb45bb13]
- Updated dependencies [e87a2474]
  - @scalar/api-reference@1.13.9

## 0.2.19

### Patch Changes

- @scalar/api-reference@1.13.7

## 0.2.18

### Patch Changes

- Updated dependencies [b53b28c1]
- Updated dependencies [460e25c0]
  - @scalar/api-reference@1.13.6

## 0.2.17

### Patch Changes

- 5ca138ee: - Removed activeBreadCrumb from api-client as its available in the slot
  - Centralized navigation logic
  - use proper anchor navigation instead of scrollIntoView, it will also be saved to history
  - scrolling down will open the next section
- Updated dependencies [09a27371]
- Updated dependencies [629ebd81]
- Updated dependencies [5ca138ee]
- Updated dependencies [5ca138ee]
- Updated dependencies [b8ce7fd5]
  - @scalar/api-reference@1.13.5

## 0.2.16

### Patch Changes

- Updated dependencies [dae1010a]
  - @scalar/api-reference@1.13.4

## 0.2.15

### Patch Changes

- Updated dependencies [87032eed]
  - @scalar/api-reference@1.13.3

## 0.2.14

### Patch Changes

- 6d777194: feat: release themes
- Updated dependencies [6d777194]
  - @scalar/api-reference@1.13.2

## 0.2.13

### Patch Changes

- 20790661: feat: add space themes
- Updated dependencies [20790661]
  - @scalar/api-reference@1.13.1

## 0.2.12

### Patch Changes

- 7582e82a: fix: classic layout stylings
- Updated dependencies [5dac9c51]
- Updated dependencies [0e0f34b3]
- Updated dependencies [97cd84e9]
- Updated dependencies [7582e82a]
  - @scalar/api-reference@1.13.0

## 0.2.11

### Patch Changes

- d5d55407: feat: expose dark mode light mode property in config
- 7d502131: fix: add markdown rendering for body schema
- Updated dependencies [d5d55407]
- Updated dependencies [7d502131]
- Updated dependencies [3e7c4cf7]
  - @scalar/api-reference@1.12.9

## 0.2.10

### Patch Changes

- 859977f8: feat: Add dynamic content type selection for request body
- Updated dependencies [859977f8]
  - @scalar/api-reference@1.12.8

## 0.2.9

### Patch Changes

- 0b66933d: fix: declare theme font for buttons and fix regressed font weight
- Updated dependencies [0b66933d]
  - @scalar/api-reference@1.12.7

## 0.2.8

### Patch Changes

- 87ed7f01: fix: markdown second level margin issue
- Updated dependencies [87ed7f01]
  - @scalar/api-reference@1.12.6

## 0.2.7

### Patch Changes

- 4513c725: feat: add intro flare for gradients
- Updated dependencies [4513c725]
  - @scalar/api-reference@1.12.5

## 0.2.6

### Patch Changes

- 06f800cc: fix: regression ui bugs
- Updated dependencies [06f800cc]
  - @scalar/api-reference@1.12.4

## 0.2.5

### Patch Changes

- bf29f8df: fix: add text/plain support
- Updated dependencies [bf29f8df]
  - @scalar/api-reference@1.12.3

## 0.2.4

### Patch Changes

- 0f9791b7: fix: add null check to cookies and proper withCredentials set on cookie addition
- Updated dependencies [0f9791b7]
  - @scalar/api-reference@1.12.2

## 0.2.3

### Patch Changes

- Updated dependencies [54be5027]
- Updated dependencies [6c4d608f]
  - @scalar/api-reference@1.12.1

## 0.2.2

### Patch Changes

- Updated dependencies [1c4f4c88]
- Updated dependencies [432d16fe]
  - @scalar/api-reference@1.12.0

## 0.2.1

### Patch Changes

- 855a6713: fix: remove caching of configuration when updating spec as prop
- Updated dependencies [855a6713]
- Updated dependencies [5f270ca4]
- Updated dependencies [6cbb5a65]
  - @scalar/api-reference@1.11.1

## 0.2.0

### Minor Changes

- 1972947f: chore: removed yjs and hocus pocus from swagger editor

### Patch Changes

- Updated dependencies [e99eb215]
- Updated dependencies [cf30daa2]
- Updated dependencies [4b28e96c]
- Updated dependencies [1972947f]
  - @scalar/api-reference@1.11.0

## 0.1.11

### Patch Changes

- 70f33ea2: fix: references mobile menu position relative bug
- Updated dependencies [70f33ea2]
  - @scalar/api-reference@1.10.2

## 0.1.10

### Patch Changes

- 01afd152: fix: sidebar on mobile doesnt close once changing active item
- Updated dependencies [01afd152]
  - @scalar/api-reference@1.10.1

## 0.1.9

### Patch Changes

- 5efb80bb: feat: add undici example requests
- a1319e8b: Switched internal component library to use ScalarComponents instead
- Updated dependencies [5efb80bb]
- Updated dependencies [8436e115]
- Updated dependencies [5d6b539b]
- Updated dependencies [c24583ba]
- Updated dependencies [a1319e8b]
- Updated dependencies [d1caa4ee]
- Updated dependencies [f2a7a214]
  - @scalar/api-reference@1.10.0

## 0.1.8

### Patch Changes

- Updated dependencies [648e5a98]
  - @scalar/api-reference@1.9.2

## 0.1.7

### Patch Changes

- edb02e76: fix: windows select menu not updating on prefers color scheme
- Updated dependencies [edb02e76]
  - @scalar/api-reference@1.9.1

## 0.1.6

### Patch Changes

- d7da3147: fix: remove duplicate slash in example and client
- Updated dependencies [d7da3147]
- Updated dependencies [c45ae5e8]
  - @scalar/api-reference@1.9.0

## 0.1.5

### Patch Changes

- d45f5a5: fix: handle root path in request generation
- Updated dependencies [f9bfa97]
- Updated dependencies [d45f5a5]
  - @scalar/api-reference@1.8.0

## 0.1.4

### Patch Changes

- Updated dependencies [4423876]
- Updated dependencies [4423876]
  - @scalar/api-reference@1.7.1

## 0.1.3

### Patch Changes

- Updated dependencies [4f2fcc3]
  - @scalar/api-reference@1.7.0

## 0.1.2

### Patch Changes

- Updated dependencies [f87910d]
  - @scalar/api-reference@1.6.1

## 0.1.1

### Patch Changes

- Updated dependencies [90ffeb5]
- Updated dependencies [98e01a2]
- Updated dependencies [c04c2ea]
- Updated dependencies [654333a]
- Updated dependencies [84c0c77]
- Updated dependencies [4e5d00e]
  - @scalar/api-reference@1.6.0

## 0.1.0

### Minor Changes

- f38bb61: chore: remove swagger editor tabs

### Patch Changes

- 349589a: feat: expose spec content updates
- Updated dependencies [349589a]
- Updated dependencies [f38bb61]
  - @scalar/api-reference@1.5.0

## 0.0.15

### Patch Changes

- Updated dependencies [b65840b]
- Updated dependencies [95fbc01]
- Updated dependencies [b65840b]
- Updated dependencies [b974eeb]
  - @scalar/api-reference@1.4.0

## 0.0.14

### Patch Changes

- 185a85d: feat: add support for content callbacks
- Updated dependencies [37b974c]
- Updated dependencies [b77d087]
  - @scalar/api-reference@1.3.0

## 0.0.13

### Patch Changes

- 79cc6ba: feat: custom Express CSS
  - @scalar/api-reference@1.2.7

## 0.0.12

### Patch Changes

- Updated dependencies [ed7cc0d]
  - @scalar/api-reference@1.2.6

## 0.0.11

### Patch Changes

- Updated dependencies [35dffe4]
- Updated dependencies [5c66be8]
  - @scalar/api-reference@1.2.5

## 0.0.10

### Patch Changes

- c3b215f: chore: no pinned peer dependency versions
- Updated dependencies [c3b215f]
  - @scalar/api-reference@1.2.4

## 0.0.9

### Patch Changes

- 55246e5: chore: rewrite all package.jsons (including their prod, dev and peer dependency requirements)
- Updated dependencies [55246e5]
- Updated dependencies [f2941f5]
  - @scalar/api-reference@1.2.3

## 0.0.8

### Patch Changes

- Updated dependencies [81490fb]
- Updated dependencies [18bb6a4]
  - @scalar/api-reference@1.2.2

## 0.0.7

### Patch Changes

- Updated dependencies [fa34e17]
- Updated dependencies [9e6cc67]
  - @scalar/api-reference@1.2.1

## 0.0.6

### Patch Changes

- Updated dependencies [678e383]
- Updated dependencies [c51124f]
- Updated dependencies [edb09a0]
  - @scalar/api-reference@1.2.0

## 0.0.5

### Patch Changes

- @scalar/api-reference@1.1.7

## 0.0.4

### Patch Changes

- Updated dependencies [36761e4]
  - @scalar/api-reference@1.1.6

## 0.0.3

### Patch Changes

- Updated dependencies [b8dc5a5]
  - @scalar/api-reference@1.1.5

## 0.0.2

### Patch Changes

- Updated dependencies [752dcf3]
  - @scalar/api-reference@1.1.4

## 0.0.1

### Patch Changes

- 4eb480e: say hello to the new @scalar/express-api-reference middleware :)
