# Blocks

Blocks are individual pieces of API documentation that you can embed in your own UI. Embed a request snippet, a complete operation, a schema, or extension values.

## Available blocks

| Block                                                   | Import                                    | Usage                                                                                                |
| ------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [Code Example](code-example.md)                         | `@scalar/blocks/code-example`             | JavaScript mounting helper or Vue component for request snippets, with client and example selection. |
| [Operation](operation.md)                              | `@scalar/blocks/operation`                | JavaScript mounting helper or Vue component for a full OpenAPI operation, with interactive examples. |
| [Schema](schema.md)                                     | `@scalar/blocks/schema`                   | JavaScript mounting helper or Vue component for schema properties, constraints, and compositions.    |
| [Specification Extensions](specification-extensions.md) | `@scalar/blocks/specification-extensions` | Vue component for selected extension values, including nested objects and arrays.                    |

The examples below assume a bundler such as Vite that supports package imports and CSS imports.

## Installation

For the JavaScript Code Example, Operation, and Schema helpers, install the block package and the workspace store used to load your API description.

```bash
npm install @scalar/blocks @scalar/workspace-store
```

For direct Vue component usage, also install Vue 3:

```bash
npm install vue
```

The Schema and Specification Extensions components receive data through props. They do not require a workspace store for inline data. Use a workspace store when loading an API description and resolving its references.

## Mount a code example

Add a target element to your page:

```html
<div id="code-example"></div>
```

Run this code in the browser after the element exists. The inline API description makes the example self-contained:

```ts
import { createCodeExample } from '@scalar/blocks/code-example'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import '@scalar/blocks/style.css'

const store = createWorkspaceStore()

await store.addDocument({
  name: 'default',
  document: {
    openapi: '3.1.0',
    info: { title: 'Hello API', version: '1.0.0' },
    servers: [{ url: 'https://api.example.com' }],
    paths: {
      '/hello': {
        get: {
          responses: { '200': { description: 'A greeting' } },
        },
      },
    },
  },
})

const block = createCodeExample('#code-example', {
  store,
  path: '/hello',
  method: 'get',
  selectedClient: 'shell/curl',
})

// Call block.destroy() when your page or component is removed.
```

To load an existing API description instead, replace `document` with `url: '/openapi.json'`. Await `store.addDocument()` before mounting. The operation must exist in the store's active OpenAPI document.

See [Code Example](code-example.md) for options, shared selections, Vue usage, and cleanup. To embed the operation details alongside request and response examples, see [Operation](operation.md).

## Styles and Vue components

Import `@scalar/blocks/style.css` once in your application. When using `CodeExample`, `Schema`, or `SpecificationExtensions` directly in Vue, put the components inside a `scalar-app` wrapper so their scoped utility styles apply. Use `light-mode` or `dark-mode` on that wrapper to choose a color mode:

```html
<div class="scalar-app light-mode">
  <!-- Render your Vue block here. -->
</div>
```

Components with floating controls also need `ScalarTeleportRoot` from `@scalar/components/teleport` inside that wrapper. The Vue examples show this setup where needed; install `@scalar/components` when importing it directly.

`createCodeExample`, `createOperation`, `createSchema`, and the `Operation` component supply both wrappers. Pass `darkMode` to choose light or dark mode, or omit it to inherit the host page's color mode.
