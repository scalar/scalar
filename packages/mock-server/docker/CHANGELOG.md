# @scalar/mock-server-docker

## 0.2.95

No changes in this release.

## 0.2.94

No changes in this release.

## 0.2.93

No changes in this release.

## 0.2.92

No changes in this release.

## 0.2.91

No changes in this release.

## 0.2.90

No changes in this release.

## 0.2.89

No changes in this release.

## 0.2.88

No changes in this release.

## 0.2.87

No changes in this release.

## 0.2.86

No changes in this release.

## 0.2.85

### Patch Changes

- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.

## 0.2.84

### Patch Changes

- [#11146](https://github.com/scalar/scalar/pull/11146): Update compatible npm dependencies for AI chat, encoding, analytics, date handling, HTTP serving, and application query caching.

## 0.2.83

No changes in this release.

## 0.2.82

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.

## 0.2.81

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.2.80

### Patch Changes

- [#11032](https://github.com/scalar/scalar/pull/11032): Update the Hono Node adapter to fix request path handling and WebSocket upgrade vulnerabilities.

## 0.2.79

No changes in this release.

## 0.2.78

## 0.2.77

### Patch Changes

- [#10811](https://github.com/scalar/scalar/pull/10811): feat(mock-server): allow disabling request validation in the Docker image with the `--no-validate-request` flag or the `VALIDATE_REQUEST=false` environment variable, so requests that violate the API description get a mock response instead of a `422`

## 0.2.76

## 0.2.75

## 0.2.74

## 0.2.73

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.
- [#10696](https://github.com/scalar/scalar/pull/10696): Upgrade Undici to 8.12.3. JSON Magic, Mock Server, Workspace Store, OpenAPI to Markdown, and Scalar App now require Node.js 22.19.0 or later; Node.js 22.0 through 22.18 are no longer supported. Undici 8 enables HTTP/2 by default.

## 0.2.72

### Patch Changes

- [#10683](https://github.com/scalar/scalar/pull/10683): Unify OpenAPI and AsyncAPI mocking in createMockServer, detecting the document format after loading it. The factory returns a Hono app for either format. WebSocket channels now require a runtime-specific upgradeWebSocket adapter; Node hosts create their own WebSocketServer. This replaces the exported createAsyncApiMockServer factory and its result/options types.

  Serve sample Galaxy events on connection in the existing Cloudflare Pages deployment.

  Expand AsyncAPI server pathname enums and serve deployment-specific AsyncAPI JSON and YAML documents automatically.

## 0.2.71

## 0.2.70

## 0.2.69

## 0.2.68

## 0.2.67

## 0.2.66

## 0.2.65

## 0.2.64

### Patch Changes

- [#10343](https://github.com/scalar/scalar/pull/10343): Restrict AsyncAPI external references to the source directory and public network addresses, and preserve the source location for preloaded documents.

  URL inputs to `createAsyncApiMockServer` also reject private network addresses, including localhost. Load local files or pass preloaded document content for local development. Docker documents supplied through `OPENAPI_DOCUMENT` resolve relative references from their temporary `/tmp/openapi.json` or `/tmp/openapi.yaml` file, confined to `/tmp`. Both OpenAPI and AsyncAPI Docker documents preserve the selected source origin.

## 0.2.63

## 0.2.62

### Patch Changes

- [#10290](https://github.com/scalar/scalar/pull/10290): Update Hono and its Node.js server, WebSocket, and OpenAPI integration dependencies.

  Replace the deprecated `@hono/node-ws` adapter with Node server v2 WebSocket support. `createAsyncApiMockServer()` now returns `websocket` instead of `injectWebSocket`. Start the server with `serve({ fetch: app.fetch, websocket })` instead of calling `injectWebSocket(server)`.

  AsyncAPI callers must upgrade to `@hono/node-server` v2. Node server v1 ignores the `websocket` option, so WebSocket channels will silently stop accepting connections if the server dependency is not upgraded.

## 0.2.61

## 0.2.60

## 0.2.59

## 0.2.58

## 0.2.57

## 0.2.56

## 0.2.55

## 0.2.54

## 0.2.53

## 0.2.52

## 0.2.51

## 0.2.50

## 0.2.49

## 0.2.48

## 0.2.47

## 0.2.46

## 0.2.45

## 0.2.44

## 0.2.43

## 0.2.42

## 0.2.41

## 0.2.40

## 0.2.39

## 0.2.38

## 0.2.37

## 0.2.36

## 0.2.35

## 0.2.34

## 0.2.33

## 0.2.32

## 0.2.31

## 0.2.30

## 0.2.29

## 0.2.28

## 0.2.27

## 0.2.26

## 0.2.25

## 0.2.24

## 0.2.23

## 0.2.22

## 0.2.21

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

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 0.2.9

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.9.9**

- **@scalar/hono-api-reference@0.10.3**

## 0.2.8

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.9.8**

- **@scalar/hono-api-reference@0.10.3**

## 0.2.7

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.9.7**

- **@scalar/hono-api-reference@0.10.3**

## 0.2.6

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.9.6**

- **@scalar/hono-api-reference@0.10.3**

## 0.2.5

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.9.5**

- **@scalar/hono-api-reference@0.10.2**

## 0.2.4

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.9.4**

- **@scalar/hono-api-reference@0.10.2**

## 0.2.3

### Patch Changes

#### Updated Dependencies

- **@scalar/hono-api-reference@0.10.1**

- **@scalar/mock-server@0.9.3**

## 0.2.2

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.9.2**

- **@scalar/hono-api-reference@0.10.0**

## 0.2.1

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.9.1**

- **@scalar/hono-api-reference@0.10.0**

## 0.2.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.9.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

- **@scalar/hono-api-reference@0.10.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 0.1.44

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.48**

- **@scalar/hono-api-reference@0.9.48**

## 0.1.43

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.47**

- **@scalar/hono-api-reference@0.9.47**

## 0.1.42

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.46**

- **@scalar/hono-api-reference@0.9.47**

## 0.1.41

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.45**

- **@scalar/hono-api-reference@0.9.46**

## 0.1.40

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.44**

- **@scalar/hono-api-reference@0.9.46**

## 0.1.39

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.43**

- **@scalar/hono-api-reference@0.9.46**

## 0.1.38

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.42**

- **@scalar/hono-api-reference@0.9.45**

## 0.1.37

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.41**

- **@scalar/hono-api-reference@0.9.44**

## 0.1.36

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.40**

- **@scalar/hono-api-reference@0.9.44**

## 0.1.35

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.39**

- **@scalar/hono-api-reference@0.9.43**

## 0.1.34

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.38**

- **@scalar/hono-api-reference@0.9.42**

## 0.1.33

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.37**
  - [#8146](https://github.com/scalar/scalar/pull/8146): fix: oauth2 confirmation page shows broken logo
  - [#8146](https://github.com/scalar/scalar/pull/8146): feat: show requested scopes on oauth2 confirmation page

- **@scalar/hono-api-reference@0.9.41**

## 0.1.32

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.36**

- **@scalar/hono-api-reference@0.9.40**

## 0.1.31

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.35**

- **@scalar/hono-api-reference@0.9.40**

## 0.1.30

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.34**

- **@scalar/hono-api-reference@0.9.40**

## 0.1.29

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.33**

- **@scalar/hono-api-reference@0.9.40**

## 0.1.28

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.32**

- **@scalar/hono-api-reference@0.9.40**

## 0.1.27

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.31**

- **@scalar/hono-api-reference@0.9.40**

## 0.1.26

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.30**

- **@scalar/hono-api-reference@0.9.40**

## 0.1.25

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.29**

- **@scalar/hono-api-reference@0.9.40**

## 0.1.24

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.28**

- **@scalar/hono-api-reference@0.9.40**

## 0.1.23

### Patch Changes

#### Updated Dependencies

- **@scalar/hono-api-reference@0.9.39**

- **@scalar/mock-server@0.8.27**

## 0.1.22

### Patch Changes

#### Updated Dependencies

- **@scalar/hono-api-reference@0.9.39**
  - [#7968](https://github.com/scalar/scalar/pull/7968): fix: export `apiReference` directly from index, removing the `Scalar` alias
  - [#7968](https://github.com/scalar/scalar/pull/7968): fix: remove `export` from internal `customTheme`

- **@scalar/mock-server@0.8.26**

## 0.1.21

### Patch Changes

#### Updated Dependencies

- **@scalar/hono-api-reference@0.9.38**

- **@scalar/mock-server@0.8.25**

## 0.1.20

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.24**

- **@scalar/hono-api-reference@0.9.37**

## 0.1.19

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.23**

- **@scalar/hono-api-reference@0.9.37**

## 0.1.18

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.22**

- **@scalar/hono-api-reference@0.9.37**

## 0.1.17

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.21**

- **@scalar/hono-api-reference@0.9.36**

## 0.1.16

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.20**

- **@scalar/hono-api-reference@0.9.36**

## 0.1.15

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.19**

- **@scalar/hono-api-reference@0.9.35**

## 0.1.14

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.18**

- **@scalar/hono-api-reference@0.9.35**

## 0.1.13

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.17**

- **@scalar/hono-api-reference@0.9.35**

## 0.1.12

### Patch Changes

- [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

#### Updated Dependencies

- **@scalar/mock-server@0.8.16**
  - [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

- **@scalar/hono-api-reference@0.9.35**
  - [#7810](https://github.com/scalar/scalar/pull/7810): docs: update documentation domain

## 0.1.11

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.15**

- **@scalar/hono-api-reference@0.9.34**

## 0.1.10

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.14**

- **@scalar/hono-api-reference@0.9.34**

## 0.1.9

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.13**

- **@scalar/hono-api-reference@0.9.33**

## 0.1.8

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.12**

- **@scalar/hono-api-reference@0.9.33**

## 0.1.7

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.11**

- **@scalar/hono-api-reference@0.9.33**

## 0.1.6

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.10**

- **@scalar/hono-api-reference@0.9.32**

## 0.1.5

### Patch Changes

- [#7698](https://github.com/scalar/scalar/pull/7698): feat: update Docker Hub description

#### Updated Dependencies

- **@scalar/hono-api-reference@0.9.32**

## 0.1.4

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.9**

- **@scalar/hono-api-reference@0.9.32**

## 0.1.3

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.8**

- **@scalar/hono-api-reference@0.9.31**

## 0.1.2

### Patch Changes

#### Updated Dependencies

- **@scalar/hono-api-reference@0.9.30**

- **@scalar/mock-server@0.8.7**

## 0.1.1

### Patch Changes

- [#7606](https://github.com/scalar/scalar/pull/7606): fix: mock server docker image does not find entrypoint

#### Updated Dependencies

- **@scalar/hono-api-reference@0.9.30**

## 0.1.0

### Minor Changes

- [#7570](https://github.com/scalar/scalar/pull/7570): feat: initial docker image for our mock server

### Patch Changes

#### Updated Dependencies

- **@scalar/mock-server@0.8.6**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

- **@scalar/hono-api-reference@0.9.30**
