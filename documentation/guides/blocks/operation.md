# Operation

Embed a complete OpenAPI operation in your own application. The Operation block renders the description, authentication requirements, parameters, request body, responses, and interactive request and response examples using the same Modern layout as Scalar API Reference.

## JavaScript usage

Install `@scalar/blocks` and `@scalar/workspace-store` using [Getting Started](getting-started.md#installation).

Add a target element to your page.

```html
<div id="operation"></div>
```

Run the following code in the browser after the target element exists. It loads Scalar Galaxy’s OpenAPI description and renders `POST /user/signup`.

```ts
import { createOperation } from '@scalar/blocks/operation'
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import '@scalar/blocks/style.css'

const store = createWorkspaceStore()

await store.addDocument({
  name: 'galaxy',
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
})

const block = createOperation('#operation', { store, path: '/user/signup', method: 'post' })
```

To use your own API description, replace the URL, path, and method. Await `store.addDocument()` before mounting. The Operation block supports operations under `paths`. Top-level webhooks and callbacks cannot be mounted as standalone operations.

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
| `headingLevel`  | Integer from `1` through `6`          | The operation heading level at mount time. It defaults to `1` for a standalone block. Set it to fit the surrounding page outline. |
| `darkMode`      | `boolean`                             | Pass `true` for dark mode or `false` for light mode. Omit it to inherit the host's color mode. |
| `navigationEventBus` | `WorkspaceEventBus` | Enables response link navigation through the host event bus. See [Response links](#response-links). |
| `onTestRequest` | `OperationProps['onTestRequest']` | Shows **Test Request** and hands off the selected request to your application. See [Test Request](#test-request) for the callback payload. |

### Active document and shared selections

The block follows the store's active OpenAPI document. If you switch to a document without a matching operation, the block keeps displaying the last match with its original document and server. When a matching document becomes active, the block updates. In Vue, the block is empty until it finds a match for the requested path and method.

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
    path="/user/signup"
    method="post"
    :heading-level="2"
  />
</template>
```

The same entry point exports the `OperationProps` type for component props and mounting options.

## Fixed and sticky headers

The request bar stays in view while its operation scrolls, and in a wide block the row of actions and the examples do too. If your page has a fixed or sticky header, set `--scalar-custom-header-height` to its height so they come to rest below the header instead of under it. Use a length with a unit, such as `64px` or `0px`.

```css
:root {
  --scalar-custom-header-height: 64px;
}
```

The block reads the variable from the element you mount it in or any element around it, so a block in its own scrolling panel can use a different value. API Reference reads the same variable (see [Fixed and sticky headers](../../themes.md#fixed-and-sticky-headers)). Blocks do not detect headers registered with `data-scalar-scroll-header`.

## Response links

To make response links interactive, pass a workspace event bus to the Operation
block and handle `scroll-to:nav-item` in your router. The event carries the
target's generated navigation ID. Links that cannot be resolved and links in
blocks mounted without a navigation event bus appear as plain text.

```ts
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'

const navigationEventBus = createWorkspaceEventBus()
const unsubscribe = navigationEventBus.on('scroll-to:nav-item', ({ id }) => {
  navigateToOperation(id)
})

const block = createOperation('#operation', { store, path: '/user/signup', method: 'post', navigationEventBus })
```

In Vue, pass the bus as `:navigation-event-bus="navigationEventBus"`. Call
`unsubscribe()` when the host no longer needs the listener.

## Test Request

Provide `onTestRequest` when mounting to show the button. The handler receives `path` and `method`, plus `exampleName` and `requestBodyCompositionSelection` when applicable. The composition selection maps request body schema paths to the chosen `oneOf` or `anyOf` variant index.

```ts
createOperation('#operation', {
  store,
  path: '/user/signup',
  method: 'post',
  onTestRequest: (request) => {
    console.log('Selected request', request)
  },
})
```

In Vue, pass the handler as `:on-test-request="handleTestRequest"`. Use the callback to open your request editor or run the request in your application.
