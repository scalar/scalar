# galaxy-scalar-com

## 0.2.33

### Patch Changes

- [#11336](https://github.com/scalar/scalar/pull/11336): Show the built-in HTTP clients alongside the SDK installation instructions in the Scalar Galaxy introduction.

## 0.2.32

### Patch Changes

- [#11218](https://github.com/scalar/scalar/pull/11218): Load the processed Scalar Galaxy OpenAPI document from the Scalar Registry so the production API reference shows SDK installation instructions and examples.

## 0.2.31

### Patch Changes

- [#9778](https://github.com/scalar/scalar/pull/9778): Initialize Galaxy mock servers on the first request to keep Cloudflare Worker startup within its CPU limit.

## 0.2.30

### Patch Changes

- [#10905](https://github.com/scalar/scalar/pull/10905): Configure a separate agent key for each Galaxy and Petstore API description.

## 0.2.29

### Patch Changes

- [#10781](https://github.com/scalar/scalar/pull/10781): feat: pick the default API reference theme from the date, using the Halloween theme throughout October

## 0.2.28

### Patch Changes

- [#10630](https://github.com/scalar/scalar/pull/10630): Load the Galaxy OpenAPI document from the registry in production while keeping the local document for previews.

## 0.2.27

### Patch Changes

- [#10683](https://github.com/scalar/scalar/pull/10683): Unify OpenAPI and AsyncAPI mocking in createMockServer, detecting the document format after loading it. The factory returns a Hono app for either format. WebSocket channels now require a runtime-specific upgradeWebSocket adapter; Node hosts create their own WebSocketServer. This replaces the exported createAsyncApiMockServer factory and its result/options types.

  Serve sample Galaxy events on connection in the existing Cloudflare Pages deployment.

  Expand AsyncAPI server pathname enums and serve deployment-specific AsyncAPI JSON and YAML documents automatically.

## 0.2.26

### Patch Changes

- [#10308](https://github.com/scalar/scalar/pull/10308): Always load the ESM API reference in Galaxy, using the published build in production and the branch-built entry point and chunks in staging and PR previews.

## 0.2.25

### Patch Changes

- [#9628](https://github.com/scalar/scalar/pull/9628): Add the Scalar Galaxy AsyncAPI document as a source on galaxy.scalar.com, so the event-driven side of the Galaxy is rendered alongside the OpenAPI reference.

## 0.2.24

### Patch Changes

- [#9576](https://github.com/scalar/scalar/pull/9576): Fix Cloudflare Pages deploys failing to publish the worker (`No such module "node:http"`). Compatibility settings now live in a `cloudflare/wrangler.jsonc` config that the deploy discovers via `--cwd`, so `nodejs_compat` is applied at runtime for both production and PR-preview environments — the `build` script's `--compatibility-*` flags only configured the dry-run bundle.

## 0.2.23

### Patch Changes

- [#9322](https://github.com/scalar/scalar/pull/9322): Render staging and PR-preview deployments with the `@scalar/api-reference` bundle built from the current branch, so reference UI changes can be reviewed before they are released. Production keeps loading the published bundle from the jsDelivr CDN.

## 0.2.22

### Patch Changes

- [#9306](https://github.com/scalar/scalar/pull/9306): chore: deploy galaxy-scalar-com to Cloudflare Pages

## 0.2.21

### Patch Changes

- [#9043](https://github.com/scalar/scalar/pull/9043): chore: move test documents to cdn
