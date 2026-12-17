# Plugins

Build custom plugins to extend the functionality of your API reference.

## Using a Plugin

```typescript
import { MyCustomPlugin } from './my-custom-plugin.ts'

const configuration = {
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
  plugins: [
    MyCustomPlugin(),
  ],
}
```

## Mermaid diagrams

The optional `@scalar/mermaid-plugin` package renders Mermaid fences with pan and zoom controls. Enable it explicitly through `plugins: [mermaidPlugin()]`; without it, fences remain code blocks and Mermaid is not loaded. See the [Mermaid guide](mermaid.md) for setup and styling.

Enabling this plugin adds Mermaid as a rendering and sanitization dependency. Diagram source may be untrusted API description content. The plugin inserts generated SVG after Scalar has sanitized the Markdown, so Mermaid's sanitizer, rather than Scalar's Markdown sanitizer, is the security boundary for diagram output. It uses Mermaid's `securityLevel: 'strict'` to sanitize content and disable callbacks. Keep that setting intact and keep the dependency updated.

## Loading a Plugin from a URL

When you use the standalone browser build (`Scalar.createApiReference`), you can also reference plugins by URL.
Each entry in `pluginUrls` must point to an ESM module that exports a plugin (the same shape as the `plugins`
entries) as its default export. The modules are imported before the API reference mounts and their default
exports are registered alongside the plugins passed directly.

```typescript
const configuration = {
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
  pluginUrls: [
    'https://cdn.jsdelivr.net/npm/@example/scalar-plugin/dist/plugin.js',
  ],
}
```

Paths starting with `/`, `./`, or `../` resolve against the page, including its `<base href>`. Unprefixed paths
ending in `.js` or `.mjs` also resolve against the page, so `plugins/my-plugin.js` loads from your own site even
when the API reference comes from a CDN.

The browser resolves other bare specifiers, such as `my-plugin`, through the page’s import map. To redirect a
file path such as `my-plugin.js` with an import map, use a URL key like `./my-plugin.js` in the map.

Unlike `plugins`, this option is JSON-serializable. That makes it possible to load plugins from integrations
that pass their configuration as JSON — for example the Docker container (`API_REFERENCE_CONFIG`) or server-side
integrations that render the configuration into the HTML — without replacing the whole bundle.

> [!WARNING]
> Each URL is imported and executed as a JavaScript module in the browser, so it runs with the same privileges
> as the page hosting the API reference. Only reference `pluginUrls` you control or fully trust — treat them like
> any other `<script>` you add to your site, and prefer pinning a specific version rather than a floating tag.

For a complete server integration example, see [custom plugins with NestJS](integrations/nestjs.md#custom-plugins).

A minimal plugin module looks like this:

```typescript
// plugin.js — served as an ESM module
export default () => ({
  name: 'my-custom-plugin',
  extensions: [],
})
```

Note: When you render the `ApiReference` component yourself (for example in a Vue app), import the plugin
and pass it via `plugins` instead.

## Community Plugins

These plugins are built and maintained by third parties. Scalar does not review, endorse, or support them.

| Plugin | Description |
| --- | --- |
| [Arazzo](https://www.npmjs.com/package/@bielu/scalar-arazzo) | Renders Arazzo workflows and steps alongside your API reference. |
| [SignalR](https://www.npmjs.com/package/@bielu/scalar-signalr) | Reads SignalR bindings from an AsyncAPI document to connect to hubs, invoke methods, and watch server events. |
| [gRPC](https://www.npmjs.com/package/@bielu/scalar-grpc) | Reads gRPC bindings from an AsyncAPI document to invoke unary and server-streaming methods over gRPC-Web. |
| [Message broker](https://www.npmjs.com/package/@bielu/scalar-broker) | Reads broker bindings from an AsyncAPI document to publish and tail messages through a server-side bridge, with a Kafka driver available. |
| [LikeC4](https://www.npmjs.com/package/@bielu/scalar-likec4) | Renders the views of a LikeC4 architecture model, from the layout `likec4 export json` writes, next to the API documents they describe. |
| [OpenRPC](https://www.npmjs.com/package/@bielu/scalar-openrpc) | Renders OpenRPC documents and lets you call JSON-RPC methods over HTTP or WebSocket. |

See the [plugin documentation](https://github.com/bielu/Bielu.AspNetCore.ApiDescriptions) for setup and the corresponding NuGet packages.

To list your plugin here, [edit this page on GitHub](https://github.com/scalar/scalar/edit/main/documentation/plugins.md) and open a pull request.

## Creating a Plugin

### Specification Extensions

The OpenAPI specification allows you to [**extend the format**](https://github.com/OAI/OpenAPI-Specification/blob/main/versions/3.1.1.md#specification-extensions).
You can add custom properties. They are always prefixed with a `x-`, here is an example:

```diff
openapi: 3.1.1
+x-defaultPlanet: 'earth'
info:
  title: Hello World
  version: 1.0
paths: {}
```

#### Render with Vue

```typescript
import type { ApiReferencePlugin } from '@scalar/types/api-reference'
import CustomVueComponent from './components/CustomVueComponent.vue'

export const XCustomExtensionPlugin = (): ApiReferencePlugin => {
  return () => {
    return {
      name: 'my-custom-plugin',
      extensions: [
        // Vue
        {
          name: 'x-defaultPlanet',
          component: CustomVueComponent,
        },
      ],
    }
  }
}
```

#### Render with React

```bash
npm install @scalar/react-renderer react react-dom
```

```typescript
import { ReactRenderer } from '@scalar/react-renderer'
import type { ApiReferencePlugin } from '@scalar/types/api-reference'
import { CustomReactComponent } from './components/CustomReactComponent'

export const XCustomExtensionPlugin = (): ApiReferencePlugin => {
  return () => {
    return {
      name: 'my-custom-plugin',
      extensions: [
        // React
        {
          name: 'x-defaultPlanet',
          /** This is a React component. 🤯 */
          component: CustomReactComponent,
          /** Pass a custom renderer to make it work. */
          renderer: ReactRenderer,
        },
      ],
    }
  }
}
```

### Custom Document Types

Use `documentTypes` to render a format other than OpenAPI or AsyncAPI. A registered type claims the document before the built-in pipelines run. Scalar handles loading, the document selector, sidebar, and deep links; your plugin supplies the navigation entries and document content.

This example renders an external workflow format with a Vue component:

```typescript
import type { ApiReferencePlugin } from '@scalar/types/api-reference'
import WorkflowDocument from './WorkflowDocument.vue'

export const WorkflowPlugin: ApiReferencePlugin = () => ({
  name: 'workflows',
  extensions: [],
  documentTypes: [{
    type: 'workflows',
    detect: (document) => document.format === 'workflows',
    traverse: ({ documentId, document }) =>
      (document.workflows as { id: string; title: string }[]).map((workflow) => ({
        id: `${documentId}/workflow/${workflow.id}`,
        title: workflow.title,
        kind: 'workflow',
      })),
    content: { component: WorkflowDocument },
  }],
})
```

Register the plugin alongside a document of that format:

```typescript
const configuration = {
  slug: 'adoption',
  plugins: [WorkflowPlugin],
  content: {
    format: 'workflows',
    info: { title: 'Pet adoption', version: '1.0.0' },
    workflows: [
      { id: 'find', title: 'Find a pet' },
      { id: 'adopt', title: 'Adopt a pet' },
    ],
  },
}
```

The content component replaces the built-in introduction and content tree. Give each section the exact ID returned by `traverse` so sidebar clicks and deep links can scroll to it:

```vue
<!-- WorkflowDocument.vue -->
<script setup lang="ts">
import type { PluginNavigationEntry } from '@scalar/types/api-reference'

const { navigation } = defineProps<{
  navigation: PluginNavigationEntry[]
}>()
</script>

<template>
  <article>
    <section v-for="entry in navigation" :id="entry.id" :key="entry.id">
      <h2>{{ entry.title }}</h2>
    </section>
  </article>
</template>
```

#### Document Type Options

| Property | Description |
|---|---|
| `type` | Stable identifier for this format. Use a unique identifier across registered types. |
| `detect(document)` | Synchronously checks the parsed document. Types run in registration order; the first match wins. Keep detection free of side effects. A thrown error counts as no match. |
| `ingest(document, { documentName })` | Optional synchronous or asynchronous normalization hook. Receives a clone and returns the document to store. API Reference maintains two stores, so this may run twice per document; keep it free of external side effects. |
| `bundle` | Defaults to `false`. Set to `true` to resolve `$ref`s using Scalar's loaders and configured fetch. Only opt in when these reference semantics fit your format. |
| `traverse({ documentName, documentId, document })` | Returns entries with `id`, `title`, optional `kind`, and optional recursive `children`. Prefix IDs with `documentId` to keep them unique across documents. |
| `content` | A `component`, optional custom `renderer`, and optional additional `props`. Custom renderers work as they do for view components, including plugins loaded through `pluginUrls`. |

An `ingest` or `traverse` error produces the existing “could not be loaded” document. Documents no type claims continue through the built-in pipelines. Claimed documents retain their content and expose an `info` object; Scalar adds an empty object if the format has none. The internal `x-scalar-document-type` marker is managed by Scalar and excluded from saved and exported documents. Do not add this marker to your input: the store strips incoming markers and assigns its own after a registered detector claims the document. Workspace snapshots retain the marker for hydration; use `addDocument` or `replaceDocument` for raw input, and `loadWorkspace` only for snapshots produced by a workspace store.

#### Content Props and Scroll Tracking

| Prop | Description |
|---|---|
| `document` | Read-only document claimed by the type. |
| `documentName` | Workspace document name, corresponding to the configured slug. |
| `documents` | Read-only map of all currently loaded workspace documents, for references to sibling documents. |
| `navigation` | Sidebar entries for the active document. |
| `eventBus` | Workspace event bus. |
| `options` | API Reference configuration options. |

Scalar cannot infer which sections your component displays. To update the selected sidebar entry and URL while scrolling, observe your sections and emit `eventBus.emit('intersecting:nav-item', { id: entry.id })` when a section becomes active. Disconnect observers when the component unmounts. The minimal component above supports sidebar clicks and deep links but does not implement scroll tracking.

Search, the API client, agent chat, and mock server do not support plugin documents yet. Ask AI is hidden for plugin documents, and request/authentication tools and the mock server reject processed plugin documents rather than interpreting their fields as OpenAPI. Registering a type adds document rendering to API Reference; it does not add request execution or format-specific validation to those surfaces.

### Themes

A plugin can add named themes to the list of available themes. Select one with `theme`, and it shows up first in the theme picker of the developer tools.

```typescript
import type { ApiReferencePlugin } from '@scalar/types/api-reference'

export const AcmeThemes: ApiReferencePlugin = () => ({
  name: 'acme-themes',
  extensions: [],
  themes: [
    {
      slug: 'acme',
      name: 'Acme',
      theme: `
.light-mode { --scalar-color-accent: #0f766e; }
.dark-mode { --scalar-color-accent: #5eead4; }`,
    },
  ],
})
```

```typescript
Scalar.createApiReference('#app', {
  url: '/openapi.json',
  plugins: [AcmeThemes],
  theme: 'acme',
})
```

The CSS works like the built-in themes: `.light-mode` and `.dark-mode` blocks that set `--scalar-*` variables. It sits on top of the default theme, so anything you leave out comes from there, and `customCss` still overrides it.

Stick to variables in those two blocks. The CSS isn't scoped, so any other selector applies to the whole page, and `@import` doesn't work because the CSS is wrapped in a cascade layer.

A few rules:

- Built-in theme names, like `moon`, `bluePlanet` or `none`, are reserved, and so are the slugs Scalar uses for them elsewhere, like `blue-planet`. A plugin theme with one of those names is skipped.
- When a slug is registered twice, the first one wins.
- An unknown `theme` renders the default theme and logs a warning in the browser.
- Plugins loaded through `pluginUrls` can register themes too. As always, `pluginUrls` needs the standalone browser build.
- The .NET, Java and Django Ninja integrations only accept built-in names for their theme option. They can load a plugin theme through `pluginUrls`, but that option can't select it.

### Lifecycle Hooks

Plugins can hook into the API Reference lifecycle to run code at specific points.

#### Available Hooks

- `onInit({ config, auth })` — Called when the API Reference is initialized. Receives the resolved configuration and the [authentication state](#reading-the-authentication-state).
- `onConfigChange({ config, auth })` — Called when the API Reference configuration changes.
- `onDestroy()` — Called when the API Reference is destroyed. Use for cleanup.

#### Example

```typescript
import type { ApiReferencePlugin } from '@scalar/types/api-reference'

export const AnalyticsPlugin = (): ApiReferencePlugin => {
  return () => {
    return {
      name: 'analytics-plugin',
      extensions: [],
      hooks: {
        onInit({ config }) {
          console.log('API Reference initialized', config)
        },
        onConfigChange({ config }) {
          console.log('Configuration changed', config)
        },
        onDestroy() {
          console.log('API Reference destroyed')
        },
      },
    }
  }
}
```

### Reading the Authentication State

Plugins can read the global authentication state — the secrets the user has entered (tokens, API keys, OAuth credentials) and the selected security schemes. This is **read-only**; plugins cannot mutate auth.

The auth accessor exposes three methods:

| Method | Description |
|---|---|
| `export()` | Returns a snapshot of the entire authentication state, keyed by document name. |
| `getAuthSecrets(documentName, schemeName)` | Returns the stored secrets for a security scheme within a document, or `undefined`. |
| `getAuthSelectedSchemas(payload)` | Returns the selected security for a document (`{ type: 'document', documentName }`) or operation (`{ type: 'operation', documentName, path, method }`), or `undefined`. |

#### From lifecycle hooks

The `auth` accessor is passed to `onInit` and `onConfigChange` alongside `config`:

```typescript
import type { ApiReferencePlugin } from '@scalar/types/api-reference'

export const AuthAwarePlugin = (): ApiReferencePlugin => {
  return () => {
    return {
      name: 'auth-aware-plugin',
      extensions: [],
      hooks: {
        onConfigChange({ auth }) {
          // Read the secrets the user entered for a specific scheme
          const secrets = auth.getAuthSecrets('my-document', 'bearerAuth')
          console.log('Current bearer token', secrets?.token)

          // Or grab a full snapshot of every document's auth state
          console.log('All auth state', auth.export())
        },
      },
    }
  }
}
```

#### From a view component

View components can reach the same accessor through the plugin manager:

```typescript
import { usePluginManager } from '@scalar/api-reference/plugins'

const pluginManager = usePluginManager()
const auth = pluginManager.getAuthState()

const selected = auth.getAuthSelectedSchemas({ type: 'document', documentName: 'my-document' })
```

### Additional Components

Plugins can inject components at specific locations in the API Reference using views.

#### Available Views

- `content.start` - Before the Introduction/Info section
- `content.end` - After the Models section
- `asyncapi.operation.actions` - In the header of every AsyncAPI operation, next to the Markdown action
- `asyncapi.channel.actions` - In the header of every AsyncAPI channel, next to the Markdown action

#### Sidebar Visibility

View components can optionally appear in the sidebar. Add a `sidebar` configuration to control this. Clicking the entry scrolls to the component, and the entry highlights as it scrolls into view, just like the built-in sections.

```typescript
{
  component: CustomComponent,
  sidebar: {
    show: true,       // true = visible in sidebar, false/omitted = hidden
    label: 'My Page', // Display text in the sidebar
  },
}
```

#### Example

```typescript
import type { ApiReferencePlugin } from '@scalar/types/api-reference'
import CustomComponent from './components/CustomComponent.vue'

export const FeedbackPlugin = (): ApiReferencePlugin => {
  return () => {
    return {
      name: 'feedback-plugin',
      extensions: [],
      views: {
        'content.start': [
          {
            component: CustomComponent,
            // Show in sidebar
            sidebar: {
              show: true,
              label: 'Getting Started',
            },
          },
        ],
        'content.end': [
          {
            component: CustomComponent,
            // Not shown in sidebar (omitted)
          },
        ],
      },
    }
  }
}
```

#### Component Props

View components receive:

- `options` - API Reference configuration options

#### AsyncAPI Header Actions

The `asyncapi.operation.actions` and `asyncapi.channel.actions` views render inline in the header of each AsyncAPI operation or channel, so a plugin can add a button there, the way OpenAPI operations show **Test Request**. They take `component`, `renderer` and `props`, but no `sidebar`.

Their components receive:

- `document` - The AsyncAPI document
- `entry` - The navigation entry (`operationName`, `channelName`, `action` and so on)
- `operation` or `channel` - The resolved operation or channel object, with `$ref`s and operation traits applied
- `eventBus` - The workspace event bus
- `options` - API Reference configuration options

```typescript
import type { ApiReferencePlugin } from '@scalar/types/api-reference'
import TryOperationButton from './components/TryOperationButton.vue'

export const WebSocketConsolePlugin = (): ApiReferencePlugin => {
  return () => {
    return {
      name: 'websocket-console',
      extensions: [],
      views: {
        'asyncapi.operation.actions': [
          {
            component: TryOperationButton,
            props: { label: 'Try it' },
          },
        ],
      },
    }
  }
}
```

#### Using React Components

```typescript
import { ReactRenderer } from '@scalar/react-renderer'
import { CustomComponent } from './components/CustomComponent'

export const FeedbackPlugin = (): ApiReferencePlugin => {
  return () => {
    return {
      name: 'feedback-plugin',
      extensions: [],
      views: {
        'content.end': [
          {
            component: CustomComponent,
            renderer: ReactRenderer,
          },
        ],
      },
    }
  }
}
```

With sidebar visibility:

```typescript
import { ReactRenderer } from '@scalar/react-renderer'
import { CustomComponent } from './components/CustomComponent'

export const FeedbackPlugin = (): ApiReferencePlugin => {
  return () => {
    return {
      name: 'feedback-plugin',
      extensions: [],
      views: {
        'content.start': [
          {
            component: CustomComponent,
            renderer: ReactRenderer,
            sidebar: {
              show: true,
              label: 'Support',
            },
          },
        ],
      },
    }
  }
}
```

# API Client Plugins

The API Reference uses the API Client to test requests. The API Client has its own plugin API and you can't pass an API Client plugin directly, to the API Reference, but you can wrap it in an API Reference plugin.

API Client Plugins can add lifecycle hooks, custom UI components, and custom response body handlers for content types the client does not natively support.

## Using a Plugin

Pass plugins when creating the API Client:

```typescript
import { createApiClientApp } from '@scalar/api-client/app'
import type { ClientPlugin } from '@scalar/oas-utils/helpers'

const myPlugin: ClientPlugin = {
  // ...
}

createApiClientApp(el, {
  layout: 'web',
  plugins: [myPlugin],
})
```

## Example: Custom Response Body Handling

When your API returns a content type the client does not natively support (for example, MessagePack), you can register a `responseBody` handler to decode and display it:

```typescript
import { createApiReference } from '@scalar/api-reference'
import type { ClientPlugin } from '@scalar/oas-utils/helpers'
import type { ApiReferencePlugin } from '@scalar/types/api-reference'

/** Msgpack API Client Plugin */
const MsgpackApiClientPlugin: ClientPlugin = {
  responseBody: [
    {
      mimeTypes: ['application/msgpack', 'application/x-msgpack'],
      decode: async (buffer) => {
        const { decode } = await import('@msgpack/msgpack')
        const decoded = decode(new Uint8Array(buffer))
        return JSON.stringify(decoded, null, 2)
      },
      language: 'json',
    },
  ],
}

/** Wrapped in an API Reference Plugin */
const MsgpackPlugin = (): ApiReferencePlugin => {
  return () => ({
    name: 'msgpack',
    extensions: [],
    apiClientPlugins: [MsgpackApiClientPlugin],
  })
}

/** Creating a new API Reference */
createApiReference(el, {
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
  plugins: [MsgpackPlugin],
})
```

Each handler in `responseBody` supports:

| Property | Description |
|---|---|
| `mimeTypes` | MIME type patterns to match (exact or wildcard like `application/vnd.*+json`). |
| `decode` | Transforms the raw `ArrayBuffer` into a string or Blob for display. |
| `language` | CodeMirror language hint for the built-in raw renderer (for example, `json`). Mutually exclusive with `rawComponent`. |
| `rawComponent` | A custom Vue component for the raw view. Mutually exclusive with `language`. |
| `previewComponent` | A custom Vue component for the preview view. |

## Lifecycle Hooks

Plugins can hook into the request lifecycle:

### `onRequestMount`

Runs when an operation view mounts, before any request is sent. Use it to warm up resources.

| Field | Type | Description |
|---|---|---|
| `document` | `OpenApiDocument` | The current OpenAPI document. |
| `operation` | `OperationObject` | The current operation. |

### `beforeRequest`

Runs before the fetch `Request` is built. Mutate `requestBuilder` to change the outgoing request.

| Field | Type | Description |
|---|---|---|
| `requestBuilder` | `RequestFactory` | The mutable request builder. Change its method, path, query, headers, body, or security before the request is built. |
| `document` | `OpenApiDocument` | The current OpenAPI document. |
| `operation` | `OperationObject` | The current operation. |
| `variablesStore?` | `VariablesStore` | The request variable store. |
| `server?` | `ServerObject \| null` | The optional active [OpenAPI Server Object](https://spec.openapis.org/oas/v3.1.1.html#server-object) selected for the request. Its `url` can be relative or include server variables, so resolve it for the plugin's runtime before making network calls. |
| `customFetch?` | `typeof fetch` | The optional host-provided fetch implementation configured for the API client. Use it for plugin-owned network calls so they use the same network channel as the request, including the desktop app's IPC-backed fetch. |

### `requestBuilt`

Runs after the fetch `Request` is built, immediately before it is sent. Outside Electron, mutate `request.headers` to change the outgoing request; its body matches the bytes sent over the wire. In Electron, Scalar sends the request payload through `customFetch` instead, so mutations to `request` do not apply and multipart body bytes can differ.

| Field | Type | Description |
|---|---|---|
| `request` | `Request` | The request built before sending. Outside Electron it is sent as-is; Electron sends the request payload through `customFetch` instead. |
| `requestBuilder` | `RequestFactory` | The builder used to create `request`. Mutating it at this stage does not change the outgoing request. |
| `document` | `OpenApiDocument` | The current OpenAPI document. |
| `operation` | `OperationObject` | The current operation. |
| `variablesStore?` | `VariablesStore` | The request variable store. |

### `responseReceived`

Runs after a response is received.

| Field | Type | Description |
|---|---|---|
| `response` | `Response` | The received response. |
| `request` | `Request` | A request rebuilt from the sent request payload. It is not the same instance as the sent request; header mutations from `requestBuilt` are absent and multipart body bytes can differ. |
| `requestBuilder` | `RequestFactory` | The builder used to create `request`. Mutating it does not change the already-sent request. |
| `document` | `OpenApiDocument` | The current OpenAPI document. |
| `operation` | `OperationObject` | The current operation. |
| `variablesStore?` | `VariablesStore` | The request variable store. |

If a hook acquires a stream reader with `response.body.getReader()`, release its lock in a `finally` block with `reader.releaseLock()` before the hook returns or throws. Scalar cannot cancel a discarded clone while its body is locked. A returned streaming response may retain the reader while consuming the stream, but it must release the reader when it finishes or is canceled.

### Example

```typescript
const authPlugin: ClientPlugin = {
  hooks: {
    beforeRequest: async ({ requestBuilder, server, customFetch }) => {
      console.log('Active server configuration:', server?.url)

      if (customFetch) {
        // Resolve an absolute URL appropriate for the plugin's runtime.
        await customFetch('https://auth.example.com/session/refresh', {
          method: 'POST',
        })
      }

      requestBuilder.headers.set('X-Custom-Header', 'value')
    },
    responseReceived: ({ response }) => {
      console.log('Response status:', response.status)
    },
  },
}
```
