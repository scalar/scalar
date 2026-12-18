# @scalar/void-server

## 2.6.3

No changes in this release.

## 2.6.2

No changes in this release.

## 2.6.1

No changes in this release.

## 2.6.0

### Minor Changes

- [#11467](https://github.com/scalar/scalar/pull/11467): Upgrade Void Server to Hono 5 and require Node.js 22.12.0 or later.

## 2.5.32

No changes in this release.

## 2.5.31

No changes in this release.

## 2.5.30

No changes in this release.

## 2.5.29

No changes in this release.

## 2.5.28

### Patch Changes

- [#11195](https://github.com/scalar/scalar/pull/11195): Update compatible dependencies for AI chat, focus management, code and Markdown rendering, HTTP requests, mock servers, and application data fetching.
- [#11165](https://github.com/scalar/scalar/pull/11165): Update compatible npm dependencies for Vue rendering, HTTP requests and serving, editor utilities, and query caching while preserving supported consumer TypeScript versions.

  Keep string target IDs valid in the production-built Floating component after the Vue update.

## 2.5.27

### Patch Changes

- [#11146](https://github.com/scalar/scalar/pull/11146): Update compatible npm dependencies for AI chat, encoding, analytics, date handling, HTTP serving, and application query caching.

## 2.5.26

No changes in this release.

## 2.5.25

### Patch Changes

- [#11099](https://github.com/scalar/scalar/pull/11099): Update compatible runtime and styling dependencies, align editor dependency versions, and preserve document-change comparisons with updated microdiff semantics.

## 2.5.24

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 2.5.23

### Patch Changes

- [#11032](https://github.com/scalar/scalar/pull/11032): Update the Hono Node adapter to fix request path handling and WebSocket upgrade vulnerabilities.

## 2.5.22

No changes in this release.

## 2.5.21

## 2.5.20

## 2.5.19

### Patch Changes

- [#10721](https://github.com/scalar/scalar/pull/10721): Update compatible dependencies while retaining the existing Node.js support and five-day release-age policy.

## 2.5.18

## 2.5.17

### Patch Changes

- [#10559](https://github.com/scalar/scalar/pull/10559): Clean up Biome warnings in package code and tests. Handle rejected debounced callbacks and await streaming writes.

## 2.5.16

## 2.5.15

## 2.5.14

## 2.5.13

## 2.5.12

## 2.5.11

### Patch Changes

- [#10290](https://github.com/scalar/scalar/pull/10290): Update Hono and its Node.js server, WebSocket, and OpenAPI integration dependencies.

  Replace the deprecated `@hono/node-ws` adapter with Node server v2 WebSocket support. `createAsyncApiMockServer()` now returns `websocket` instead of `injectWebSocket`. Start the server with `serve({ fetch: app.fetch, websocket })` instead of calling `injectWebSocket(server)`.

  AsyncAPI callers must upgrade to `@hono/node-server` v2. Node server v1 ignores the `websocket` option, so WebSocket channels will silently stop accepting connections if the server dependency is not upgraded.

## 2.5.10

### Patch Changes

- [#10190](https://github.com/scalar/scalar/pull/10190): Update Hono to allow HTTP QUERY requests in default CORS preflight responses.
- [#10136](https://github.com/scalar/scalar/pull/10136): Restore modal and single-file reference tests, update layout selectors, and remove stale comments. Named-resource resolution remains unsupported and is tested explicitly.

## 2.5.9

## 2.5.8

## 2.5.7

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 2.5.6

## 2.5.5

## 2.5.4

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 2.5.3

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 2.5.2

### Patch Changes

- [#9608](https://github.com/scalar/scalar/pull/9608): Add logger options to `createVoidServer`.

## 2.5.1

## 2.5.0

### Minor Changes

- [#9346](https://github.com/scalar/scalar/pull/9346): feat: add WebSocket echo endpoint with connection timeout

## 2.4.13

## 2.4.12

## 2.4.11

## 2.4.10

## 2.4.9

## 2.4.8

## 2.4.7

### Patch Changes

- [#8945](https://github.com/scalar/scalar/pull/8945): fix zip responses to return a valid archive with request JSON payload

## 2.4.6

## 2.4.5

### Patch Changes

- [#8820](https://github.com/scalar/scalar/pull/8820): fix stream endpoint headers for server-sent events

## 2.4.4

## 2.4.3

### Patch Changes

- [#8466](https://github.com/scalar/scalar/pull/8466): chore: new build pipeline

## 2.4.2

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.4.1**
  - [#8420](https://github.com/scalar/scalar/pull/8420): fix TypeScript access to navigator.userAgentData in isMacOS without ts-expect-error

## 2.4.1

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.4.0**
  - [#8336](https://github.com/scalar/scalar/pull/8336): feat: support flushing any pending operations

## 2.4.0

### Minor Changes

- [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.3.0**
  - [#8322](https://github.com/scalar/scalar/pull/8322): chore: bump required node version to >=22 (LTS)

## 2.3.11

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.18**
  - [#8314](https://github.com/scalar/scalar/pull/8314): chore: limit concurrent operations while migrating workspaces

## 2.3.10

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.17**
  - [#8310](https://github.com/scalar/scalar/pull/8310): refactor: move helpers to the helpers package to share primitive helpers

## 2.3.9

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.16**
  - [#8248](https://github.com/scalar/scalar/pull/8248): fix: local storage migration script

## 2.3.8

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.15**
  - [#8212](https://github.com/scalar/scalar/pull/8212): chore: version bump

## 2.3.7

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.14**
  - [#8207](https://github.com/scalar/scalar/pull/8207): chore: version bump

## 2.3.6

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.13**
  - [#7826](https://github.com/scalar/scalar/pull/7826): feat: added migrator for v1 local storage to v2 indexdb

## 2.3.5

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.12**
  - [#8178](https://github.com/scalar/scalar/pull/8178): chore: package bump due to ci failure

## 2.3.4

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.11**
  - [#8016](https://github.com/scalar/scalar/pull/8016): feat: move history and auth into their own store

## 2.3.3

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.10**
  - [#7963](https://github.com/scalar/scalar/pull/7963): feat: unify is-object helpers

## 2.3.2

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.9**
  - [#7894](https://github.com/scalar/scalar/pull/7894): fix: the import and export of redirect to proxy

## 2.3.1

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.8**
  - [#7751](https://github.com/scalar/scalar/pull/7751): fix: auth persistence

## 2.3.0

### Minor Changes

- [#7720](https://github.com/scalar/scalar/pull/7720): feat: escape html and xml, add security headers, add more tests

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.7**
  - [#7720](https://github.com/scalar/scalar/pull/7720): feat: escape XML in json2xml

## 2.2.18

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.6**
  - [#7661](https://github.com/scalar/scalar/pull/7661): fix: all issues for client modal v2 preparation

## 2.2.17

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.5**
  - [#7605](https://github.com/scalar/scalar/pull/7605): fix: all issues for client modal v2 preparation

## 2.2.16

### Patch Changes

- [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job

#### Updated Dependencies

- **@scalar/helpers@0.2.4**
  - [#7581](https://github.com/scalar/scalar/pull/7581): fix: npm publish job
  - [#7567](https://github.com/scalar/scalar/pull/7567): feat: add code samples to client v2

## 2.2.15

### Patch Changes

#### Updated Dependencies

- **@scalar/helpers@0.2.3**
  - [#7575](https://github.com/scalar/scalar/pull/7575): feat: add support for object examples + hide body when empty

## 2.2.14

### Patch Changes

- Updated dependencies [[`f7c24e4`](https://github.com/scalar/scalar/commit/f7c24e4995580649dbc3cb87007a683f5dd91f7c)]:
  - @scalar/helpers@0.2.2

## 2.2.13

### Patch Changes

- Updated dependencies [[`21aa62e`](https://github.com/scalar/scalar/commit/21aa62e2ebdd262cb5aa53658c3b659736660722)]:
  - @scalar/helpers@0.2.1

## 2.2.12

### Patch Changes

- Updated dependencies [[`9ec8adf`](https://github.com/scalar/scalar/commit/9ec8adfea017333dee5bc3949104232f7dc57f4a)]:
  - @scalar/helpers@0.2.0

## 2.2.11

### Patch Changes

- Updated dependencies [[`bfd814a`](https://github.com/scalar/scalar/commit/bfd814a4219660face190041cc4845182b56ab03), [`86f028d`](https://github.com/scalar/scalar/commit/86f028deb0b456f923edd261f5f4b0fa9b616b7d)]:
  - @scalar/helpers@0.1.3

## 2.2.10

### Patch Changes

- Updated dependencies [[`d86f1d6`](https://github.com/scalar/scalar/commit/d86f1d6911ecbca70b011a2a0efb6d6e0eca59bb), [`cded2d6`](https://github.com/scalar/scalar/commit/cded2d6c087418c3c44731d344d0827a87b78b74)]:
  - @scalar/helpers@0.1.2

## 2.2.9

### Patch Changes

- Updated dependencies [[`9c9dbba`](https://github.com/scalar/scalar/commit/9c9dbbaa940667303f0ace59469fd78c2a741937), [`4bec1ba`](https://github.com/scalar/scalar/commit/4bec1ba332e919c4ee32dcfbfb07bd8ee42c4d74)]:
  - @scalar/helpers@0.1.1

## 2.2.8

### Patch Changes

- Updated dependencies [[`fddf294`](https://github.com/scalar/scalar/commit/fddf294b00dd8c9eb5c713c338f2ec6e3f62523d), [`c1ecd0c`](https://github.com/scalar/scalar/commit/c1ecd0c6096f3fbe2e3d8ad3794ea718bb6bce66)]:
  - @scalar/helpers@0.1.0

## 2.2.7

### Patch Changes

- Updated dependencies [[`6ec8c29`](https://github.com/scalar/scalar/commit/6ec8c299d912111b029e8058979d00968b70691a)]:
  - @scalar/helpers@0.0.13

## 2.2.6

### Patch Changes

- Updated dependencies [3f6d0b9]
  - @scalar/helpers@0.0.12

## 2.2.5

### Patch Changes

- c075323: fix: duplicate xml definition

## 2.2.4

### Patch Changes

- Updated dependencies [bff46e5]
  - @scalar/helpers@0.0.11

## 2.2.3

### Patch Changes

- Updated dependencies [821717b]
  - @scalar/helpers@0.0.10

## 2.2.2

### Patch Changes

- 714b197: feat: support base64 unicode characters
- 98c55d0: feat: better xml rendering
- Updated dependencies [98c55d0]
- Updated dependencies [0e747c7]
  - @scalar/helpers@0.0.9

## 2.2.1

### Patch Changes

- 2d7f995: refactor: use more common straight apostrophe ' instead of the real apostrophe ’

## 2.2.0

### Minor Changes

- 483ca93: chore: require Node 20 (or above)

## 2.1.1

### Patch Changes

- 8c7bad8: chore: move build tooling to esbuild

## 2.1.0

### Minor Changes

- e489824: feat: use hono logger

### Patch Changes

- e489824: feat: add /stream for server side events

## 2.0.17

### Patch Changes

- 238c8e8: fix: void server docker deployment

## 2.0.16

### Patch Changes

- fc6a45e: refactor: use stricter TS config

## 2.0.15

### Patch Changes

- fa6afe8: chore: code formatting
- 1223c1f: chore: code style

## 2.0.14

### Patch Changes

- ad75a55: fix: doesn’t reply with xml header

## 2.0.13

### Patch Changes

- a40999d: chore: added type safety rule noUncheckedIndexedAccess

## 2.0.12

### Patch Changes

- e911047: Add default exports

## 2.0.11

### Patch Changes

- 8380788: feat: query parameter arrays

## 2.0.10

### Patch Changes

- a8fc60d: feat: respond with no content for /204

## 2.0.9

### Patch Changes

- 1e77c9d: fix: file undefined (Node 18)

## 2.0.8

### Patch Changes

- 1c5e924: chore: remove node:buffer import
- f4e0edc: fix: wrong directory in package.json

## 2.0.7

### Patch Changes

- a28ba3b: chore: remove undici dependency

## 2.0.6

### Patch Changes

- 9b035b0: chore: remove stale packages

## 2.0.5

### Patch Changes

- 796717d: fix: Node 18 does not have File

## 2.0.4

### Patch Changes

- 122b1ea: feat: force json responses for all paths ending with .json
- 122b1ea: feat: force xml responses for all paths ending with .xml

## 2.0.3

### Patch Changes

- 1a5b8af: feat: form data and multipart form data
- 0bc904e: feat: routes for all HTTP errors e.g. /503

## 2.0.2

### Patch Changes

- 94e68ab: chore: upgrade typescript to 5.5

## 2.0.1

### Patch Changes

- 4999486: feat: html and xml responses

## 2.0.0

### Major Changes

- 1af9124: init
