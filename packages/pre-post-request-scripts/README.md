# Scalar Scripts

[![Version](https://img.shields.io/npm/v/%40scalar/scripts)](https://www.npmjs.com/package/@scalar/pre-post-request-scripts)
[![Downloads](https://img.shields.io/npm/dm/%40scalar/scripts)](https://www.npmjs.com/package/@scalar/pre-post-request-scripts)
[![License](https://img.shields.io/npm/l/%40scalar%2Fmock-server)](https://www.npmjs.com/package/@scalar/pre-post-request-scripts)
[![Discord](https://img.shields.io/discord/1135330207960678410?style=flat&color=5865F2)](https://discord.gg/scalar)

Post-response scripts for your OpenAPI documents.

---

Scalar is an open-source API platform for teams who want beautiful developer interfaces without vendor lock-in.

- **[API References](https://scalar.com/products/api-references/getting-started)** — Interactive API documentation from OpenAPI and AsyncAPI specs.
- **[Developer Docs](https://scalar.com/products/docs/getting-started)** — Write in Markdown/MDX, generate API references, sync with two-way Git.
- **[SDK Generator](https://scalar.com/products/sdk-generator/getting-started)** — Type-safe SDKs and CLIs in TypeScript, Python, Go, PHP, Java, and Ruby.
- **[API Client](https://scalar.com/products/api-client/getting-started)** — Open-source, offline-first Postman alternative built on OpenAPI.

20M+ monthly npm installs · 15,500+ GitHub stars · MIT licensed · [scalar.com](https://scalar.com)

---

Scripts are executed with the official Postman sandbox runtime (`postman-sandbox`), so the `pm` API behavior follows Postman semantics.

> Note: This is intended to be used as a plugin with @scalar/api-client.

## Installation

```bash
npm install @scalar/pre-post-request-scripts
```

## Usage

Include the script plugin in the `plugins` option when you create the API Client modal.

```ts
import { requestScriptsPlugin } from '@scalar/pre-post-request-scripts/plugins'

const plugins = [requestScriptsPlugin()]
```

Serve the web sandbox on the same origin at `/sandbox.html`. The sandbox page loads
`@scalar/pre-post-request-scripts/sandbox` as a separate module entry and supplies the Content Security Policy for script execution.

If your host serves the sandbox at another path, import `setWebSandboxPath` from
`@scalar/pre-post-request-scripts` and call it with the canonical path before mounting the client.

## Script Runtime

- Uses the official Postman sandbox package: <https://github.com/postmanlabs/postman-sandbox>
- Scripts run as Postman `test` scripts, so `pm.response`, `pm.test`, and `pm.expect` are provided by Postman
- Script results are surfaced in the Tests panel via the plugin

## Workspace dependency patch

This repository overrides Postman Collection's Faker dependency and patches its dynamic-variable generators for Faker 10. Use Node.js 24 for workspace development, as specified in the root `.nvmrc`. Postman's CommonJS code loads Faker's ES modules with `require()`, which needs a compatible Node.js version; see the [Faker 10 migration guide](https://fakerjs.dev/guide/upgrading).

The override and patch apply only to workspace installs. Published packages keep `postman-collection` external, so installing this package separately from npm still uses Postman's Faker 5 dependency. The workspace patch also does not update prebuilt vendor code.

## Community

We are API nerds. You too? Let's chat on Discord: <https://discord.gg/scalar>

## License

The source code in this repository is licensed under [MIT](https://github.com/scalar/scalar/blob/main/LICENSE).
