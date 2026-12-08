# Operation

Embed a complete OpenAPI operation in your own application. The Operation block renders the description, authentication requirements, parameters, request body, responses, and interactive request and response examples using the same Modern layout as Scalar API Reference.

## JavaScript usage

Install `@scalar/blocks` and `@scalar/workspace-store` using [Getting Started](getting-started.md#installation).

Add a target element to your page.

```html
<div id="operation"></div>
```

Run the following code in the browser after the target element exists. It loads a complete example API description and renders `POST /users`.

```ts
import { createOperation } from '@scalar/blocks/operation'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import '@scalar/blocks/style.css'

const store = createWorkspaceStore()

await store.addDocument({
  name: 'users',
  document: {
    openapi: '3.1.0',
    info: { title: 'Users API', version: '1.0.0' },
    servers: [{ url: 'https://api.example.com' }],
    paths: {
      '/users': {
        post: {
          summary: 'Create user',
          description: 'Create an account with the supplied name.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name'],
                  properties: { name: { type: 'string' } },
                },
                example: { name: 'Ada' },
              },
            },
          },
          responses: {
            '201': {
              description: 'The created user',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { id: { type: 'integer' }, name: { type: 'string' } },
                  },
                  example: { id: 1, name: 'Ada' },
                },
              },
            },
          },
        },
      },
    },
  },
})

const block = createOperation('#operation', { store, path: '/users', method: 'post' })
```

To load an existing API description, pass `url: '/openapi.json'` in place of `document`. Await `store.addDocument()` before mounting.

## JavaScript API

`createOperation(element, options)` takes a CSS selector or an `HTMLElement`. It throws if the element cannot be found or the active OpenAPI document has no matching operation.

The helper returns the Vue `app` and a `destroy()` method. Call `block.destroy()` when removing the block to unmount it and clean up its event subscriptions.

### Options

| Option          | Type                                  | Description |
| --------------- | ------------------------------------- | ----------- |
| `store`         | `WorkspaceStore`                      | **Required.** The workspace store containing the active OpenAPI document. |
| `path`          | `string`                              | **Required.** The path template as written in the API description, such as `/users/{id}`. |
| `method`        | `string`                              | **Required.** The operation key. Use lowercase for standard methods such as `post`, and the exact key for additional methods. |
| `id`            | `string`                              | The section's anchor ID. The block generates one when omitted. |
| `headingLevel`  | Integer from `1` through `6`          | The operation heading level. It defaults to `1` for a standalone block. Set it to fit the surrounding page outline. |
| `darkMode`      | `boolean`                             | Pass `true` for dark mode or `false` for light mode. Omit it to inherit the host's color mode. |
| `onTestRequest` | `OperationProps['onTestRequest']` | Shows **Test Request** and hands off the selected request to your application. See [Test Request](#test-request) for the callback payload. |

### Active document and shared selections

The block follows the store's active OpenAPI document. The block is empty while the selected operation is unavailable and renders again when a matching operation becomes available.

The request example uses the selected server from the most specific scope available, in this order.

1. Operation
2. Path item
3. Document

Client and example selections are written to the workspace store. Blocks that use the same store can follow those selections when they support the chosen client or example.

## Vue usage

Import the `Operation` component and the stylesheet. Pass a loaded workspace store using the same options as the JavaScript helper. The component provides the Scalar style and teleport wrappers.

```vue
<script setup lang="ts">
import { Operation } from '@scalar/blocks/operation'
import type { WorkspaceStore } from '@scalar/workspace-store/client'
import '@scalar/blocks/style.css'

const { store } = defineProps<{ store: WorkspaceStore }>()
</script>

<template>
  <Operation
    :store="store"
    path="/users"
    method="post"
    :heading-level="2"
  />
</template>
```

The same entry point exports the `OperationProps` type for component props and mounting options.

## Test Request

Provide `onTestRequest` when mounting to show the button. The handler receives `path` and `method`, plus `exampleName` and `requestBodyCompositionSelection` when applicable. The composition selection maps request body schema paths to the chosen `oneOf` or `anyOf` variant index.

```ts
createOperation('#operation', {
  store,
  path: '/users',
  method: 'post',
  onTestRequest: (request) => {
    console.log('Selected request', request)
  },
})
```

In Vue, pass the handler as `:on-test-request="handleTestRequest"`. Use the callback to open your request editor or run the request in your application.
