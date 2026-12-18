# Configuration

You can pass a - what we call universal - configuration object to fine-tune your API reference.

> **Note:** This page covers the runtime configuration object for the API Reference used to control how Scalar displays your API docs.
>
> This is NOT the `scalar.config.json` (used for the [Docs](guides/docs/configuration/scalar.config.json.md)).

## Universal Configuration

It is universal, because it works in all environments. You can pass it to the JS API directly, or you can use it in one of our integrations.

Let's say you are working with just an HTML file, that's how you pass the configuration:

```javascript
Scalar.createApiReference('#app', {
  // Your configuration goes here…
  url: '…'
})
```

Or — just as an example — in the Hono server framework, you would pass the same configuration like this:

```javascript
app.get(
  '/doc',
  Scalar({
    // Your configuration goes here…
    url: '…'
  }),
)
```

## API Documents

There is just one thing that is really required to render at least something: The content.

There are a bunch of ways to pass your API document:

### URL

Pass an absolute or relative URL to your API document.

```javascript
Scalar.createApiReference('#app', {
  url: '/openapi.json'
})
```

This can be JSON or YAML.

It's the recommended way to pass your API document. In most cases, the document can be cached by the browser and subsequent requests are pretty fast then, even if the document grows over time.

> No OpenAPI document? All backend frameworks have some kind of OpenAPI generator. Just search for "yourframework generate openapi document".

### Content

> While this approach is convenient for quick setup, it may impact performance for large documents. For optimal performance with large API documents, consider using a URL to an external document instead.

You can just directly pass JSON/YAML content:

```javascript
Scalar.createApiReference('#app', {
  content: `{
    "openapi": "3.1.0",
    "info": {
      "title": "Hello World",
      "version": "1.0.0"
    },
    "paths": {
      // …
    }
  }`
})
```

### Multiple Documents

Add multiple API documents to render all of them. We will need a slug and title to distinguish them in the UI and in the URL. You can just omit those attributes, and we will try our best to still distinguish them, though.

```javascript
Scalar.createApiReference('#app', {
  sources: [
    // API #1
    {
      title: 'Scalar Galaxy', // optional, would fallback to 'API #1'
      slug: 'scalar-galaxy', // optional, would be auto-generated from the title or the index
      url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
    },
    // API #2
    {
      url: 'https://example.com/openapi.json',
    },
    // API #3
    {
      content: '{ "openapi": "3.1.1", … }',
    }
  ]
})
```

The first one in the list is the default one. Sometimes, this list is auto-generated and you might want to explicitly set the default like this:

```javascript
Scalar.createApiReference('#app', {
  sources: [
    // API #1
    {
      url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
    },
    // API #2
    {
      url: 'https://example.com/openapi.json',
      // This will make it the default document:
      default: true,
    }
  ]
})
```

### Multiple Configurations

Sometimes, you want to modify the configuration for your API documents. And the good news is: You can.

Pass an array of configurations to render multiple documents with specific configurations:

```javascript
Scalar.createApiReference('#app', [
  // Configuration #1
  {
    title: 'Scalar Galaxy', // optional, would fallback to 'API #1'
    slug: 'scalar-galaxy', // optional, would be auto-generated from the title or the index
    url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
    customCss: `body { background-color: #BADA55}`
  },
  // Configuration #2
  {
    url: 'https://example.com/openapi.json',
    customCss: `body { background-color: #c0ffee}`
  },
  // Configuration #3
  {
    content: '{ "openapi": "3.1.1", … }',
    customCss: `body { background-color: #facade}`
  }
])
```

By default, the first one in the list will be the default configuration. You can explicitly set one with `default: true`:

```javascript
Scalar.createApiReference('#app', [
  {
    url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
  },
  {
    url: 'https://example.com/openapi.json',
  },
  {
    // Make this the default configuration:
    default: true,
    content: '{ "openapi": "3.1.1", … }',
  }
])
```

### Multiple Configurations with Sources (Advanced)

You can even combine multiple configurations that each have their own set of sources. This gives you maximum flexibility in organizing and configuring your API documents:

```javascript
Scalar.createApiReference('#app', [
  // Configuration #1
  {
    // With sources! 🤯
    sources: [
      // API #1
      {
        url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
      },
      // API #2
      {
        url: 'https://example.com/openapi.json',
        // This will make it the default document:
        default: true,
      }
    ]
  },
  // Configuration #2
  {
    url: 'https://example.com/openapi.json',
  },
  // Configuration #3
  {
    sources: [
      {
        content: '{ "openapi": "3.1.1", … }',
      }
    ]
  }
])
```

### JSON or YAML

It is completely up to you whether you want to pass JSON or YAML. None of the differences make really a big difference, but here is a short overview:

* JSON is faster to parse for the browser
* JSON is supported natively in basically any environment
* YAML is easier to write, especially if you want multiline text (for example for descriptions)
* YAML is easier to read for humans
* YAML documents tend to be a little bit smaller

## Agent

Agent adds an AI chat interface to your API reference. Users can ask questions about your API and get contextual answers based on your OpenAPI document.

- Enabled by default on `http://localhost` for testing (10 free messages)
- Won’t appear in production unless a key is provided
- Requires an [Agent key](guides/agent/key.md) for production deployments
- Your OpenAPI document is uploaded on first message

We do not currently support AsyncAPI for Agent. An [AsyncAPI](asyncapi.md) document still renders as an API reference, but Agent skips it, so it will not answer questions about your channels or messages. Need it? Tell us on [GitHub](https://github.com/scalar/scalar/issues/new) or email [support@scalar.com](mailto:support@scalar.com).

Related: [How to get an Agent key](guides/agent/key.md)

```js
Scalar.createApiReference('#app', {
  sources: [
    {
      url: 'https://registry.scalar.com/@your-namespace/apis/your-api/latest?format=json',
      agent: {
        key: 'put-your-agent-scalar-key-here',
      },
    },
  ],
})
```

To disable Agent:

```js
Scalar.createApiReference('#app', {
  // Disable Agent entirely
  agent: {
    disabled: true,
  },
})
```

## Properties

Configuration properties to customize the behavior and appearance of your API reference.

### authentication

**Type:** `AuthenticationConfiguration`

To make authentication easier you can prefill the credentials for your users:

```javascript
{
  authentication: {
    // The OpenAPI file has keys for all security schemes.
    // Specify which security scheme(s) should be used by default.
    // Can be a single string:
    preferredSecurityScheme: 'my_custom_security_scheme',
    // Or an array for multiple schemes (OR relationship):
    preferredSecurityScheme: ['scheme1', 'scheme2'],
    // Or an array of arrays for complex AND/OR relationships:
    preferredSecurityScheme: [['scheme1', 'scheme2'], 'scheme3'],

    // Define security scheme configurations:
    securitySchemes: {
      // For API Key
      apiKeyHeader: {
        name: 'X-API-KEY',
        in: 'header',
        value: 'tokenValue',
      },
      // For HTTP Bearer
      httpBearer: {
        token: 'xyz token value',
      },
      // For HTTP Basic
      httpBasic: {
        username: 'username',
        password: 'password',
      },
      // For OAuth2
      oauth2: {
        flows: {
          authorizationCode: {
            // Provide a token that is used instead of calling the auth provider
            token: 'auth code token',
            // Prefill client id or secret
            'x-scalar-client-id': 'your-client-id',
            clientSecret: 'your-client-secret',
            // Overwrite values from the OpenAPI document
            authorizationUrl: 'https://auth.example.com/oauth2/authorize',
            tokenUrl: 'https://auth.example.com/oauth2/token',
            'x-scalar-redirect-uri': 'https://your-app.com/callback',
            // Use PKCE for additional security: 'SHA-256', 'plain', or 'no'
            // PKCE can be used with or without a client secret.
            // For public clients, leave clientSecret empty and clear any stored Client Secret.
            'x-usePkce': 'SHA-256',
            // Preselected scopes
            selectedScopes: ['profile', 'email'],
            // Set additional query parameters for the Authorization request
            'x-scalar-security-query': {
              prompt: 'consent',
              audience: 'scalar'
            },
            // Set additional body parameters for the Token request
            'x-scalar-security-body': {
              audience: 'scalar'
            },
            // Custom token name for non-standard OAuth2 responses (default: 'access_token')
            'x-tokenName': 'custom_access_token',
            // Specify where OAuth2 credentials should be sent: 'header' or 'body'
            'x-scalar-credentials-location': 'header'
          },
          clientCredentials: {
            token: 'client credentials token',
            'x-scalar-client-id': 'your-client-id',
            clientSecret: 'your-client-secret',
            tokenUrl: 'https://auth.example.com/oauth2/token',
            // Preselected scopes
            selectedScopes: ['profile', 'api:read'],
            // Custom token name for non-standard OAuth2 responses (default: 'access_token')
            'x-tokenName': 'custom_access_token',
            // Specify where OAuth2 credentials should be sent: 'header' or 'body'
            'x-scalar-credentials-location': 'body'
          },
          implicit: {
            token: 'implicit flow token',
            'x-scalar-client-id': 'your-client-id',
            authorizationUrl: 'https://auth.example.com/oauth2/authorize',
            'x-scalar-redirect-uri': 'https://your-app.com/callback',
            // Preselected scopes
            selectedScopes: ['openid', 'profile'],
            // Custom token name for non-standard OAuth2 responses (default: 'access_token')
            'x-tokenName': 'custom_access_token'
          },
          password: {
            token: 'password flow token',
            'x-scalar-client-id': 'your-client-id',
            clientSecret: 'your-client-secret',
            tokenUrl: 'https://auth.example.com/oauth2/token',
            username: 'default-username',
            password: 'default-password',
            selectedScopes: ['profile', 'email'],
            // Custom token name for non-standard OAuth2 responses (default: 'access_token')
            'x-tokenName': 'custom_access_token',
            // Specify where OAuth2 credentials should be sent: 'header' or 'body'
            'x-scalar-credentials-location': 'header'
          },
        },
        // Set default scopes for all flows
        'x-default-scopes': ['profile', 'email']
      }
    },
  }
}
```

For OAuth2 `authorizationCode` flows, setting `x-usePkce` to `'SHA-256'` or `'plain'` enables PKCE. The Client Secret input remains visible because confidential clients can use both PKCE and a client secret. When a secret is present, Scalar uses it to authenticate token exchange and refresh requests according to `x-scalar-credentials-location`: HTTP Basic authentication for `'header'`, or `client_secret` in the request body for `'body'`.

For public clients, leave `clientSecret` empty or omit it, and clear any stored Client Secret in the authentication form. With an empty secret, Scalar omits both `client_secret` and HTTP Basic authentication and sends `client_id` in the request body. Stored credentials take precedence over configuration values, so removing `clientSecret` from the configuration does not clear a previously entered secret.

In credential fields, **X / Clear Value** empties only that field. **Reset to default** releases that field's override and restores its current document or configured value. It appears only when the field has a default that differs from the current value: the document or configured value, or for Redirect URL the current page URL. A cleared access token keeps **Reset to default** so you can get back to the Authorize form. Clearing Auth URL or Token URL keeps the source URL available for reset; authorization reports a missing URL until you restore or enter one. PKCE and Credentials Location use fixed choices and have no clear button. **Clear tokens** removes the current flow's access and refresh tokens, while **Reset discovery** removes the stored OpenID Connect discovery form.

The `authentication` configuration accepts:

- `preferredSecurityScheme`: Specifies which security scheme(s) to use by default. Can be:
  - A single security scheme name (string)
  - An array of security scheme names (OR relationship)
  - An array containing strings or arrays of strings (AND/OR relationship)
- `securitySchemes`: An object mapping security scheme names to their configurations. Each security scheme can be configured with type-specific options.
- `createAnySecurityScheme`: When `true`, shows generic "Add new authentication" options (API Key, HTTP Basic, OAuth2 flows, etc.) in the auth dropdown alongside the schemes defined in your OpenAPI document. Default: `false`.
- `allowedSecuritySchemes`: Optional array of scheme names to show in authentication choices and forms. Omit to show all schemes; `[]` hides all choices. When provided, generic authentication creation is hidden. An AND combination is hidden if any member is excluded. This is a visibility setting: it does not change credentials sent with requests, saved selections, or server authorization.

Individual `sources` can override `authentication`. These overrides merge recursively with the shared authentication configuration; document values win and arrays replace shared arrays:

```js
Scalar.createApiReference('#app', {
  authentication: {
    securitySchemes: { Basic: { username: 'demo' } },
  },
  sources: [
    {
      url: '/public.json',
      authentication: {
        preferredSecurityScheme: 'OAuth',
        allowedSecuritySchemes: ['OAuth'],
      },
    },
    {
      url: '/internal.json',
      authentication: {
        preferredSecurityScheme: 'Basic',
        allowedSecuritySchemes: ['Basic'],
      },
    },
  ],
})
```

Keep the preferred scheme consistent with the allowlist. User selections still take precedence over the configured preferred scheme.

For header API keys, set `x-scalar-token-prefix` to add a prefix without storing it in the credential:

```javascript
{
  authentication: {
    securitySchemes: {
      tokenAuth: {
        'x-scalar-token-prefix': 'token',
      },
    },
  },
}
```

This overrides the same extension in the API description. Set it to an empty string to disable a document's prefix. Readers enter only the credential; both generated samples and actual requests add the prefix. See [header API-key token prefixes](./openapi.md#header-api-key-token-prefixes).

### baseServerURL

**Type:** `string`

Sets the base for relative OpenAPI server URLs after Scalar substitutes server variables. A configured base includes its path prefix. Without a configured base, Scalar resolves relative server URLs against the API description's HTTP(S) URL when available. An empty expansion uses the configured base or the directory containing the API description.

With either base, bare values such as `api.example.com/v1`, `api.example.com:8080/v1`, and `myhost:8080/v1` resolve as paths. To target that host, use an explicit URL such as `https://api.example.com:8080/v1` or `//api.example.com:8080/v1`.

When you pass an API description inline through `content` and omit `baseServerURL`, Scalar still recognizes dotted values such as `api.example.com/v1` as hostnames. Use an explicit URL to target the same host whether you load the description by URL or pass it inline.

```javascript
{
  baseServerURL: 'https://scalar.com'
}
```

### content

**Type:** `string | Record<string, any> | () => Record<string, any>`

Directly pass an API document (JSON or YAML) as a string:

```javascript
{
  content: '{ "openapi": "3.1.1" }'
}
```

Or as a JavaScript object:

```javascript
{
  content: {
    openapi: '3.1.1',
  }
}
```

Or as a callback returning the actual document:

```javascript
{
  content() {
    return {
      openapi: '3.1.1',
    }
  }
}
```

### customCss

**Type:** `string`

You can pass custom CSS directly to the component. This is helpful for the integrations for Fastify, Express, Hono and others where it's easier to add CSS to the configuration.

In Vue or React you'd probably use other ways to add custom CSS.

```javascript
{
  customCss: `* { font-family: "Comic Sans MS", cursive, sans-serif; }`
}
```

### darkMode

**Type:** `boolean`

Whether dark mode is on or off initially (light mode).

**Default:** `false`

```javascript
{
  darkMode: true
}
```

### defaultHttpClient

**Type:** `string | { targetKey: string, clientKey: string }`

**Default:** `shell/curl` for built-in clients

Set the default HTTP client using its full client ID. The object form, such as `{ targetKey: 'node', clientKey: 'fetch' }`, is also supported.

```javascript
{
  defaultHttpClient: 'node/fetch',
}
```

When the configured built-in client is unavailable, Scalar falls back to a custom code sample when present, then to `shell/curl` or the first available built-in client. To select a custom code sample explicitly, use its `custom/` ID.

```javascript
{
  defaultHttpClient: 'custom/python',
}
```

This selects `custom/python`, matching a Python entry in `x-codeSamples`. The language is lowercased in the ID. Repeated languages use suffixes such as `python/1`. An operation without that sample falls back to its first custom sample, then an available built-in client. An explicit default takes precedence over a previously saved selection.

### showDefaultClientsWithSdkInstallation

Show built-in HTTP clients alongside the SDK tabs from `info.x-scalar-sdk-installation` in the introduction's Client Libraries card. Defaults to `false`, which shows only SDK tabs when installation instructions are available.

SDK tabs appear first, followed by the built-in `featuredClients`. Additional clients remain available in **More**, and `httpClients` and `hiddenClients` still apply. Selecting an SDK tab selects its matching custom operation example; selecting a built-in client selects its generated examples. You do not need to provide custom examples for the built-in clients.

```js
const configuration = {
  showDefaultClientsWithSdkInstallation: true,
}
```

### featuredClients

**Type:** `AvailableClient[]`

The "Client Libraries" block shows a row of featured clients as tabs, the other clients can be found under "More" menu. By default the featured clients are `shell/curl`, `ruby/native`, `node/undici`, `php/guzzle` and `python/python3`.

Pass a list of client ids (`target/client`) to choose which clients are featured and in which order. Scalar skips IDs that are unknown or unavailable under `httpClients` and `hiddenClients`.

```javascript
{
  featuredClients: ['shell/curl', 'node/fetch', 'python/requests', 'java/okhttp'],
}
```

### defaultOpenFirstTag

**Type:** `boolean`

Whether to open the first tag if the URL doesn't contain a specific target.

**Default:** `true`

```javascript
{
  defaultOpenFirstTag: false
}
```

### defaultOpenAllTags

**Type:** `boolean`

Whether to always start with all tags open, regardless of the URL.

**Default:** `false`

```javascript
{
  defaultOpenAllTags: true
}
```

### multipartNaming

**Type:** `'indexed-dot'`

Set `multipartNaming: 'indexed-dot'` to use names such as `profile.name` and `certificates[0].name` in the form editor, sent requests, and code samples for `multipart/form-data` and `application/x-www-form-urlencoded` bodies. This supports ASP.NET Core `[FromForm]` model binding for nested objects and arrays. Arrays of files or scalar values use repeated field names. If an indexed collection skips positions, Scalar includes `.index` fields so ASP.NET Core can bind the remaining items.

```js
Scalar.createApiReference('#app', {
  url: '/openapi.json',
  multipartNaming: 'indexed-dot',
})
```

Configure the ASP.NET Core integration with its fluent option.

```csharp
app.MapScalarApiReference(options => options.WithMultipartNaming(ScalarMultipartNaming.IndexedDot));
```

Spring Boot uses `scalar.multipart-naming=indexed-dot`. FastAPI and Django Ninja expose the option as `multipart_naming="indexed-dot"`. Docker and Rust accept `"multipartNaming": "indexed-dot"` in their JSON configuration.

Omit the option to use OpenAPI multipart encoding. Ordered parts and nested multipart media types follow their declared encoding.

### interpolateRequestVariables

**Type:** `boolean`

**Default:** `true`

Set `interpolateRequestVariables: false` to treat `{{…}}` as literal text in request editors and outgoing requests. This includes tokens that match environment variables and built-ins such as `{{$guid}}`. The editors display the braces as ordinary text and turn off variable suggestions. OpenAPI path and server parameters written with single braces still resolve, and request parameter values follow their normal URL encoding rules.

```js
Scalar.createApiReference('#app', {
  url: '/openapi.json',
  interpolateRequestVariables: false,
})
```

In .NET, call `options.DisableRequestVariableInterpolation()` or set `options.InterpolateRequestVariables = false`. Spring Boot uses `scalar.interpolate-request-variables=false`. FastAPI and Django Ninja expose `interpolate_request_variables=False`. Docker and Rust accept `"interpolateRequestVariables": false` in their JSON configuration.

### defaultRequestBodyView

**Type:** `'form' | 'raw'`

Which view the request body editor opens in for structured (JSON/YAML) bodies. Use `form` to start in the schema-driven form view, or `raw` for the code editor. When a body cannot be shown as a form, Scalar falls back to `raw`.

**Default:** `'raw'`

```javascript
{
  defaultRequestBodyView: 'form'
}
```

You can also set this per document with the `x-scalar-default-request-body-view` extension in your OpenAPI document, which takes precedence over this option:

```yaml
openapi: 3.1.0
x-scalar-default-request-body-view: form
info:
  title: Example
  version: 1.0.0
```

### documentDownloadType

**Type:** `'json' | 'yaml' | 'both' | 'direct' | 'none'`

Sets the file type of the document to download, set to `'none'` to hide the download button.

**Default:** `'both'`

```javascript
{
  documentDownloadType: 'json'
}
```

When `'direct'` is passed, it just outputs a regular link to the passed URL.

### expandAllModelSections

**Type:** `boolean`

By default the models are all closed in the model section at the bottom, this flag will open them all by default.

**Default:** `false`

```javascript
{
  expandAllModelSections: true
}
```

### expandAllParameters

**Type:** `boolean`

Show parameter details by default. Set to `false` to start path, query, header, and cookie parameters collapsed. Click a parameter to show its details. Names, types, and required markers stay visible.

The default is `true`. This does not change response or nested schema expansion settings.

Deep-object query parameters with expandable fields start as one collapsed group, regardless of the number of fields. Open the group to see its bracket-named fields. Parameters without expandable fields keep their ordinary presentation. Grouping does not change the API client.

```js
Scalar.createApiReference('#app', {
  url: 'https://registry.scalar.com/@scalar/apis/galaxy/latest?format=json',
  expandAllParameters: false,
})
```

### expandAllResponses

**Type:** `boolean`

By default response sections are closed in the operations. This flag will open them by default.

**Default:** `false`

```javascript
{
  expandAllResponses: true
}
```

On a collapsed response, the media type picker only shows on hover or focus. To make it always stay visible, you can override it in your [theme](themes.md):

```javascript
{
  customCss: `.parameter-item-content-type { opacity: 1 !important; }`
}
```

### maxVisibleRequestBodyProperties

**Type:** `number`

The maximum number of top-level request body properties shown before the “Show N more properties” control. Accepts non-negative integers; `0` shows all top-level properties. Invalid values fall back to `12`.

This option does not expand nested properties. Use `expandAllSchemaProperties` to control nested expansion separately. Increasing the limit can affect performance for very large request bodies.

**Default:** `12`

```javascript
{
  maxVisibleRequestBodyProperties: 0
}
```

### expandAllSchemaProperties

**Type:** `boolean`

When true, nested child properties are expanded by default. Each row keeps its
own disclosure control (the +/- control in the row's gutter), so readers can
still collapse sections manually.

Warning: this can cause performance issues on big documents.

**Default:** `false`

```javascript
{
  expandAllSchemaProperties: true
}
```

### favicon

**Type:** `string`

You can specify the path to a favicon to be used for the documentation.

```javascript
{
  favicon: '/favicon.svg'
}
```

### forceDarkModeState

**Type:** `'dark' | 'light'`

Force dark mode to always be this state no matter what.

```javascript
{
  forceDarkModeState: 'dark'
}
```

### hideClientButton

**Type:** `boolean`

Whether to show the client button from the reference sidebar and modal.

**Default:** `false`

```javascript
{
  hideClientButton: true
}
```

### hideDarkModeToggle

**Type:** `boolean`

Whether to show the dark mode toggle.

**Default:** `false`

```javascript
{
  hideDarkModeToggle: true
}
```

### showExtensions

Display selected OpenAPI extensions on Paths Object and Path Item values within each operation, as well as operations, parameters, response headers, and schema fields without writing a plugin. For AsyncAPI, selected extensions also appear on channels, operations, messages, servers, and replies. Trait extensions follow the existing merge rules, including null deletion. Disabled by default.
Works in both layouts and the standalone browser build:

```js
Scalar.createApiReference('#app', {
  url: '/openapi.json',
  showExtensions: ['x-scopes'],
})
```

Keys must start with `x-`. Selected keys appear in configuration order, using the exact key as the label.
Values appear as compact schema-style rows. Arrays show their values without type labels or visible indices, and objects show their property names. Top-level values start expanded; nested collections can be expanded with the disclosure button.
Missing keys are omitted; `false`, `0`, `null`, and empty arrays or objects remain visible. Values are displayed as text, not HTML or Markdown.

The same selection applies to fields in request and response bodies and the Models section, including nested fields. Extensions on the API description root, tags, and response objects are not displayed.
It does not change authentication behavior. Existing plugin components take precedence for keys they render.

### showOperationId

**Type:** `boolean`

Every operation can have a `operationId`, a unique string used to identify the operation, but it's optional.

By default we don't render it in the UI. If it's helpful to show it to your users, enable it like this:

**Default:** `false`

```javascript
{
  showOperationId: true
}
```

### showBadgesInSidebar

**Type:** `boolean`

Whether to show [`x-badges`](openapi.md#x-badges) in the sidebar, next to the titles of operations, webhooks, tags, tag groups (`x-tagGroups`) and models. Badges with `position: before` show before the title, all other badges after it.

By default, badges only show in the content and the sidebar looks the same as before.

**Default:** `false`

```javascript
{
  showBadgesInSidebar: true
}
```

### hideModels

**Type:** `boolean`

Hide schema models (`components.schemas` or `definitions`) from the sidebar, search, and content. For AsyncAPI, this also hides the **Messages** section.

**Default:** `false`

```javascript
{
  hideModels: true
}
```

### hideModelNames

**Type:** `boolean`

Show structural types such as `object` and `array of object` instead of model names in schema type labels and operation headings. This applies to request bodies, responses, parameters, and headers, including nested properties. Model section headings and composition selector labels keep their names so models and alternatives remain identifiable.

This option does not hide the models section. Use `hideModels` separately to hide that section.

**Default:** `false`

```javascript
{
  hideModelNames: true
}
```

### modelsSectionLabel

**Type:** `'Models' | 'Schemas' | string`

Label for the `components.schemas` section in the sidebar, main content, and search. Use `Schemas` for OpenAPI terminology; `Models` is the default for backward compatibility. Any custom string is supported.

**Default:** `'Models'`

```javascript
{
  modelsSectionLabel: 'Schemas'
}
```

### localization

**Type:** `{ locale?: string, direction?: 'ltr' | 'rtl' | 'auto', translations?: object }`

Localizes the API Reference UI and controls text direction (LTR/RTL). See the dedicated
[Localization](localization.md) page for the full reference, including the built-in locales and how
to override individual labels.

```javascript
{
  localization: {
    locale: 'de',
  },
}
```

### hideOpenInAiLinks

**Type:** `boolean`

Set to `true` to hide the ChatGPT, Claude, Perplexity, Grok, and Cursor AI links in each operation’s **Open in** menu in the modern layout. If [MCP](#mcp) is enabled with a URL, the button changes to **Connect MCP** and offers installation in Cursor and VS Code. Otherwise, the menu is hidden.

**Default:** `false`

```javascript
{
  hideOpenInAiLinks: true
}
```

| Integration | Option |
| --- | --- |
| .NET | Call `options.HideOpenInAiLinks()` or set `options.HideOpenInAiLinks = true`. |
| Spring Boot Web MVC and WebFlux | Set `scalar.hide-open-in-ai-links=true`. |
| FastAPI and Django Ninja | Pass `hide_open_in_ai_links=True`. |
| Rust | Pass `"hideOpenInAiLinks": true` in the JSON configuration. |
| Docker | Set `"hideOpenInAiLinks": true` in `API_REFERENCE_CONFIG`. |

### hideSearch

**Type:** `boolean`

Whether to show the sidebar search bar.

**Default:** `false`

```javascript
{
  hideSearch: true
}
```

### hideTestRequestButton

**Type:** `boolean`

Whether to show the "Test Request" button. When `true`, the authentication panel is also hidden, since it is only relevant when test requests are available.

**Default:** `false`

```javascript
{
  hideTestRequestButton: true
}
```

### httpClients

**Type:** `string[]`

Limit which built-in HTTP clients appear in Client Libraries, its More menu, and operation code sample pickers. Use a full client ID such as `node/undici` to select one client, or a target wildcard such as `shell/*` to include every client for that target.

```javascript
{
  httpClients: ['node/fetch', 'node/undici', 'shell/*'],
  defaultHttpClient: 'node/fetch',
}
```

Omit `httpClients` to use the existing client list. Pass `[]` to hide all generated HTTP client examples. Unknown entries are ignored, and `hiddenClients` can further reduce the list. Use `featuredClients` to choose the tabs and their order among the available clients. Custom code samples and SDK installation tabs remain available.

In FastAPI and Django Ninja, use `http_clients=["node/fetch", "shell/*"]` and `default_http_client="node/fetch"`. In .NET, use `.WithHttpClients("node/fetch", "shell/*").WithDefaultHttpClient("node/fetch")`. In Spring Boot, set `scalar.http-clients` to a list and set `scalar.default-http-client=node/fetch` for a built-in default. The Java default client model uses the integration's built-in target and client enums.

### hiddenClients

**Type:** `array | true | object`

We're generating code examples for a long list of popular HTTP clients. You can control which are shown by passing an array of clients, to hide the given clients.

Pass an empty array `[]` to show all available clients:

```javascript
{
  hiddenClients: []
}
```

Pass an array of individual clients to hide just those clients:

```javascript
{
  hiddenClients: ['fetch']
}
```

Here's a list of all clients that you can potentially hide:

<!-- AUTO-GENERATED:CLIENTS START -->
<!-- This section is automatically generated. Do not edit manually. -->
<!-- Source: packages/snippetz/src/clients/index.ts -->
<!-- Generator: packages/snippetz/scripts/generate-markdown-docs.ts -->

```js
{
  hiddenClients: {
    // Angular
    angular: ['httpclient'],
    // C
    c: ['libcurl'],
    // Clojure
    clojure: ['clj_http'],
    // C#
    csharp: ['httpclient', 'restsharp'],
    // Dart
    dart: ['http'],
    // F#
    fsharp: ['httpclient'],
    // Go
    go: ['native'],
    // HTTP
    http: ['http1.1'],
    // Java
    java: ['asynchttp', 'nethttp', 'okhttp', 'unirest'],
    // JavaScript
    js: ['axios', 'fetch', 'jquery', 'ofetch', 'xhr'],
    // Julia
    julia: ['http'],
    // Kotlin
    kotlin: ['okhttp'],
    // Node.js
    node: ['axios', 'fetch', 'ofetch', 'undici'],
    // Objective-C
    objc: ['nsurlsession'],
    // OCaml
    ocaml: ['cohttp'],
    // PHP
    php: ['curl', 'guzzle', 'laravel'],
    // PowerShell
    powershell: ['restmethod', 'webrequest'],
    // Python
    python: ['aiohttp', 'httpx_async', 'httpx_sync', 'python3', 'requests'],
    // R
    r: ['httr2'],
    // Ruby
    ruby: ['native'],
    // Rust
    rust: ['reqwest'],
    // Shell
    shell: ['curl', 'httpie', 'wget'],
    // Swift
    swift: ['nsurlsession'],
  }
}
```

<!-- AUTO-GENERATED:CLIENTS END -->

But you can also pass `true` to **hide all** HTTP clients. If you have any custom code examples (`x-scalar-examples`) in your API definition, these still render:

```javascript
{
  hiddenClients: true
}
```

---

You can also provide an `object` where each **key** corresponds to a language,
and each **value** specifies the visibility behavior for the clients of that language.

* `true` — hides all clients for the specified language
* `false` — shows all clients for the specified language
* `['client1', 'client2']` — hides only the listed clients for the specified language

```typescript
{
  hiddenClients: {
    c: false,
    js: true,
    shell: ['httpie'], // show all except `httpie`
  },
}
```

### layout

**Type:** `'modern' | 'classic'`

The layout style to use for the API reference.

**Default:** `'modern'`

```javascript
{
  layout: 'modern' // or 'classic'
}
```

### metaData

**Type:** `object`

You can pass information to the config object to configure meta information out of the box.

```javascript
{
  metaData: {
    title: 'Page title',
    description: 'My page description',
    ogDescription: 'Still about my my page',
    ogTitle: 'Page title',
    ogImage: 'https://example.com/image.png',
    twitterCard: 'summary_large_image',
    // Add more...
  }
}
```

### mcp

**Type:** `{ name: string; url: string; disabled?: boolean }` (optional)

MCP (Model Context Protocol) configuration. When provided, enables MCP integration so users can connect their API reference to MCP-compatible tools. Omit this option to leave MCP disabled.

Related: [MCP guide](guides/agent/mcp.md)

- **name** — Display name for the MCP server.
- **url** — URL of the MCP server.
- **disabled** — Optional. When `true`, disables the MCP integration.

With a `url`, each operation in the modern layout also offers the server in its row of actions: a button copies the URL, and a menu offers installation in Cursor or VS Code. The menu is labeled **Connect MCP** when no AI links are available and **Open in** otherwise.

```javascript
{
  mcp: {
    name: 'My API',
    url: 'https://mcp.example.com',
  }
}
```

To disable MCP explicitly:

```javascript
{
  mcp: {
    name: 'My API',
    url: 'https://mcp.example.com',
    disabled: true,
  }
}
```

### operationTitleSource

**Type:** `'summary' | 'path'`

Whether the sidebar display text and search should use the operation summary or the operation path.

**Default:** `'summary'`

```javascript
{
  operationTitleSource: 'path'
}
```

### orderRequiredPropertiesFirst

**Type:** `boolean`

Whether to order required properties first in schema objects. When enabled, required properties will be displayed before optional properties in model definitions.

**Default:** `true`

```javascript
{
  orderRequiredPropertiesFirst: true
}
```

### orderSchemaPropertiesBy

**Type:** `'alpha' | 'preserve'`

Control how schema properties are ordered in model definitions. Can be set to:

- `'alpha'`: Sort properties alphabetically by name
- `'preserve'`: Preserve the order from the OpenAPI Document

**Default:** `'alpha'`

```javascript
// Preserve original ordering
{
  orderSchemaPropertiesBy: 'preserve'
}
```

### urlRouting

Controls whether navigation reads from and writes to the browser URL. Defaults to `true`.

Set `urlRouting: false` when embedding Scalar in a dialog or a page with its own routing. Scalar starts at the configured default API description and keeps navigation in internal state. Selecting sections, scrolling, switching API descriptions, and opening Test Request leave the host URL unchanged.

In this mode, Scalar ignores incoming deep links, URL redirects, and browser Back/Forward navigation. `pathRouting` does not enable URL synchronization when `urlRouting` is `false`. Section links do not restore the selected section when reopened. For multiple API descriptions in `sources`, set `urlRouting: false` on the shared configuration. When using an array of separate configurations, set it on each configuration.

```js
const configuration = {
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
  urlRouting: false,
}
```

### pathRouting

**Type:** `{ basePath: string }`

Configuration for path-based routing instead of hash-based routing. Your server must support this routing method.

```javascript
{
  pathRouting: {
    basePath: '/standalone-api-reference'
  }
}
```

### persistSelectedClient

**Type:** `boolean`

**Default:** `true`

Save and restore the selected code sample client using local storage. Set this to `false` to prevent reads and writes to `scalar-reference-selected-client-v2`, including when `defaultHttpClient` is configured. Client selection still works for the current page, and existing stored values are left untouched. Authentication persistence is controlled separately by `persistAuth`.

```javascript
{
  persistSelectedClient: false
}
```

The same option is available through the integrations:

| Integration                                              | Disable selected client persistence                                                     |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| JavaScript and TypeScript integrations, including React  | `persistSelectedClient: false` in the API Reference configuration                       |
| .NET (ASP.NET Core, Aspire, AWS Lambda, Azure Functions) | `options.DisableSelectedClientPersistence()` or `options.PersistSelectedClient = false` |
| Java (Spring MVC and WebFlux)                            | `scalar.persistSelectedClient=false`                                                    |
| FastAPI and Django Ninja                                 | `persist_selected_client=False`                                                         |
| Rust                                                     | `"persistSelectedClient": false` in the JSON configuration                              |
| Docker                                                   | `"persistSelectedClient": false` inside `API_REFERENCE_CONFIG`                          |

### persistAuth

**Type:** `boolean`

Whether to persist authentication credentials in local storage. This allows the authentication state to be maintained across page reloads.

**Default:** `false`

```javascript
{
  persistAuth: true
}
```

> [!WARNING]
> Persisting authentication information in the browser's local storage may present security risks in certain environments. Use this feature with caution based on your security requirements.

### telemetry

**Type:** `boolean`

Whether to enable telemetry when an analytics plugin is loaded.

By default, the open-source version of Scalar does not track anything at all. There is an optional analytics plugin that we load on our own platform to get a tiny bit of insight into how people use Scalar. If you self-host Scalar or use it as a library, no tracking happens unless you explicitly load that plugin.

If the analytics plugin is loaded and you still want to disable tracking, set `telemetry: false`. This will opt out of all event capturing.

**Default:** `true`

```javascript
{
  telemetry: false
}
```

### plugins

**Type:** `ApiReferencePlugin[]`

Pass an array of custom plugins that you want. [Read more about plugins here.](plugins.md)

```javascript
{
  plugins: [
    XCustomExtensionPlugin(),
  ],
}
```

### pluginUrls

**Type:** `string[]`

Pass URLs of ESM modules that export a plugin as their default export. Paths starting with `/`, `./`, or `../` and unprefixed paths ending in `.js` or `.mjs` resolve against the page, including its `<base href>`. The browser resolves other bare specifiers through the page’s import map. The modules are imported before the API reference mounts and their default exports are registered alongside the plugins passed via `plugins`. Unlike `plugins`, this option is JSON-serializable, so it also works in integrations that pass their configuration as JSON. Only supported by the standalone browser build (`Scalar.createApiReference`). [Read more about plugins here.](plugins.md)

```javascript
{
  pluginUrls: [
    'https://cdn.jsdelivr.net/npm/@example/scalar-plugin/dist/plugin.js',
  ],
}
```

### proxyUrl

**Type:** `string`

Making requests to other domains is restricted in the browser and requires [CORS headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS). It's recommended to use a proxy to send requests to other origins.

```javascript
{
  proxyUrl: 'https://proxy.example.com'
}
```

You can use our hosted proxy:

```javascript
{
  proxyUrl: 'https://proxy.scalar.com'
}
```

If you like to run your own, check out our [example proxy written in Go](https://github.com/scalar/scalar/tree/main/projects/proxy-scalar-com).

Please note: You may not use just any reverse proxy, but need to use a proxy that adheres to the Scalar Proxy API. See the example to learn more.

### trustedLocalOrigins

**Type:** `string[]`

Explicit HTTP or HTTPS origins on your development network. Requests from the API Client and OAuth requests to these origins bypass remote proxies. A same-origin proxy or a proxy that Scalar treats as local remains eligible. The authorization popup and device verification links accept HTTP on a listed origin. OAuth metadata URLs follow their own TLS requirements.

Use one exact origin per entry, with the scheme, literal hostname, and port if needed. A trailing slash is optional. List each subdomain explicitly, without wildcards. Scalar ignores entries with paths, query strings, fragments, or credentials.

Configure the option in your Scalar application configuration and include the origin of the token endpoint if it differs from the authorization endpoint. Direct requests are subject to browser CORS and mixed-content rules. Use HTTPS for identity providers that handle real credentials.

API description fetching, temporary share-link uploads, and requests sent by Scalar Agent use the standard proxy rules.

```javascript
{
  trustedLocalOrigins: ['http://auth.dev.internal:8080'],
}
```

For ASP.NET Core, use `options.WithTrustedLocalOrigins("http://auth.dev.internal:8080")`. For Spring Boot, use `scalar.trusted-local-origins[0]=http://auth.dev.internal:8080`. For FastAPI or Django Ninja, use `trusted_local_origins=["http://auth.dev.internal:8080"]`.

The Electron desktop app applies its own policy for opening URLs in the system browser. This setting is available to embedded API Reference and browser API Client integrations.

### oauth2RedirectUri

**Type:** `string`

Default OAuth 2.0 redirect URI used to prefill authorization code and implicit flows in the API client.

This is useful for desktop wrappers like Electron where the page URL is often `file://...`, which OAuth providers usually reject.

```javascript
{
  oauth2RedirectUri: 'myapp://oauth/callback'
}
```

### schemaKeyboardNav

**Type:** `boolean`

Enables arrow-key navigation over the schema disclosure toggles, following the
APG tree pattern's bindings (arrows, Home, End). Off by default until
screen-reader interaction questions are settled; the flat Tab order works
regardless.

**Default:** `false`

```javascript
{
  schemaKeyboardNav: true
}
```

### searchHotKey

**Type:** `string`

Key used with CTRL/CMD to open the search modal.

**Default:** `'k'` (e.g. CMD+k)

```javascript
{
  searchHotKey: 'l'
}
```

### servers

**Type:** `Server[]`

Pass a list of servers to override the servers in your API document.

```javascript
{
  servers: [
    {
      url: 'https://api.scalar.com',
      description: 'Production',
    },
    {
      url: 'https://sandbox.scalar.com:{port}',
      description: 'Development sandboxes',
      variables: {
        port: {
          default: '8080',
        }
      }
    },
  ]
}
```

### showSidebar

**Type:** `boolean`

Whether the sidebar should be shown.

**Default:** `true`

```javascript
{
  showSidebar: true
}
```

### showDeveloperTools

**Type:** `'always' | 'localhost' | 'never'`

Whether and when to show the developer tools. By default only shows on `localhost` (and other domains used for development).

**Default:** `'localhost'`

When a development server on your own machine serves the reference (`localhost`, `*.localhost` or a loopback address such as `127.0.0.1`, `[::1]` or `0.0.0.0`, on a port such as `:3000`), it also invites you to the API Hosting beta once, in a popup that opens shortly after a load in which you have not started reading yet (with several API descriptions, once all of them have loaded). It does not come back after that, in any project on the same host. It never appears anywhere else, including `.test` domains, other machines on your network and apps that ship the reference in a web view.

To hide the toolbar, SDK generation buttons, local sidebar promotion, and the API Hosting beta invitation, set:

```javascript
{
  showDeveloperTools: 'never'
}
```

### theme

**Type:** `string`

You don't like the color scheme? We've prepared some themes for you:

Can be one of: **alternate**, **default**, **moon**, **purple**, **solarized**, **bluePlanet**, **saturn**, **kepler**, **mars**, **deepSpace**, **laserwave**, **none**, or the slug of a theme a plugin registered. [Read more about plugin themes here.](plugins.md#themes)

**Default:** `'default'`

```javascript
{
  theme: 'default'
}
```

### url

**Type:** `string`

Pass the URL of an API document (JSON or YAML).

```javascript
{
  url: '/openapi.json'
}
```

### withDefaultFonts

**Type:** `boolean`

**Deprecated.** Scalar uses the system font stack and no longer loads web fonts, so this option has no effect. It is still accepted, so existing configurations keep working.

To use a different font, load it yourself and overwrite the `--scalar-font` and `--scalar-font-code` CSS variables, as described in [Themes](themes.md).

**Default:** `true`

## Methods
Custom functions to control specific behaviors and URL generation.

### customFetch

**Type:** `(input: string | URL | globalThis.Request, init?: RequestInit) => Promise<Response>`

Custom [fetch function](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API) used both when loading the API document and when sending "Test Request" calls from the API client. Can be used to add custom headers, attach credentials (for example `credentials: 'include'`), handle auth, etc.

```javascript
{
  customFetch: (input: string | URL | globalThis.Request, init?: RequestInit) => {
    return window.fetch(input, { ...init, credentials: 'include' })
  }
}
```

> The previous `fetch` option is deprecated. It still works and is migrated automatically (with a console warning), but new code should use `customFetch`.

### generateHeadingSlug

**Type:** `(heading: Heading) => string`

Customize how heading URLs are generated. This function receives the heading and returns a string ID that controls the entire URL hash.

> Note: This must be passed through JavaScript, setting a data attribute will not work.

```javascript
// Default behavior - results in hash: #description/heading-slug
{
  generateHeadingSlug: (heading) => `#description/${heading.slug}`
}

// Custom example
{
  generateHeadingSlug: (heading) => `#custom-section/${heading.slug}`
}
```

### generateModelSlug

**Type:** `(model: { name: string }) => string`

Customize how model URLs are generated. This function receives the model object and returns a string ID. Note that `model/` will automatically be prepended to the result.

> Note: This must be passed through JavaScript, setting a data attribute will not work.

```javascript
// Default behavior - results in hash: #model/model-name
{
  generateModelSlug: (model) => slug(model.name)
}

// Custom example - results in hash: #model/custom-prefix-model-name
{
  generateModelSlug: (model) => `custom-prefix-${model.name.toLowerCase()}`
}
```

### generateOperationSlug

**Type:** `(operation: Operation) => string`

Customize how operation URLs are generated. This function receives the operation object containing `path`, `operationId`, `method`, and `summary`. Note that `tag/tag-name/` will automatically be prepended to the result.

Scalar removes leading slashes and collapses repeated slashes in custom slugs. When operations collide, each operation gets a stable suffix. Update any bookmarks that used the shared, unsuffixed anchor.

> Note: This must be passed through JavaScript, setting a data attribute will not work.

```javascript
// Default behavior - results in hash: #tag/tag-name/post-path
{
  generateOperationSlug: (operation) => `${operation.method}${operation.path}`
}

// Custom example - results in hash: #tag/tag-name/v1-post-users
{
  generateOperationSlug: (operation) =>
    `v1-${operation.method.toLowerCase()}-${operation.path.replace('/', '-')}`
}
```

### generateTagSlug

**Type:** `(tag: Tag) => string`

Customize how tag URLs are generated. This function receives the tag object and returns a string ID. Note that `tag/` will automatically be prepended to the result.

Returning an empty string uses the default slug derived from the tag name. Tagged endpoints include that segment even if their own slugs are unique. For example, update a bookmark from `#tag/list` to `#tag/accounts/list` for the Accounts tag. Choose unique slugs for the tags themselves. Automatic collision suffixes apply to operations and webhooks.

> Note: This must be passed through JavaScript, setting a data attribute will not work.

```javascript
// Default behavior - results in hash: #tag/tag-name
{
  generateTagSlug: (tag) => slug(tag.name)
}

// Custom example - results in hash: #tag/v1-tag-name
{
  generateTagSlug: (tag) => `v1-${tag.name.toLowerCase()}`
}
```

### generateWebhookSlug

**Type:** `(webhook: { name: string; method?: string }) => string`

Customize how webhook URLs are generated. This function receives the webhook object containing the name and an optional HTTP method. Note that `webhook/` will automatically be prepended to the result.

When webhooks collide, each webhook gets a stable suffix. Update any bookmarks that used the shared, unsuffixed anchor.

> Note: This must be passed through JavaScript, setting a data attribute will not work.

```javascript
// Default behavior - results in hash: #webhook/webhook-name
{
  generateWebhookSlug: (webhook) => slug(webhook.name)
}

// Custom example - results in hash: #webhook/v1-post-user-created
{
  generateWebhookSlug: (webhook) =>
    `v1-${webhook.method?.toLowerCase()}-${webhook.name}`
}
```

### setPageTitle

**Type:** `(input: { title: string; document: { title: string; slug: string } }) => string`

Customize the browser tab title. The function is called whenever the section in view changes — on sidebar clicks, on scroll, and when switching documents — and receives the title of the section currently in view together with the active API document.

> Note: This must be passed through JavaScript, setting a data attribute will not work.

```js
// Results in a title like: Scalar Galaxy – Create a user
{
  setPageTitle: ({ title, document }) => `${document.title} – ${title}`
}
```

### tagsSorter

**Type:** `'alpha' | (a: Tag, b: Tag) => number`

Sort tags alphanumerically (`'alpha'`):

```javascript
{
  tagsSorter: 'alpha'
}
```

### operationsSorter

**Type:** `'alpha' | 'method' | ((a: OperationSortValue, b: OperationSortValue) => number)`

Sort operations alphanumerically (`'alpha'`) or by HTTP method (`'method'`):

**Default:** `'alpha'`

```javascript
{
  operationsSorter: 'alpha'
}
```

Or specify a custom function to sort the operations:

```javascript
{
  operationsSorter: (a, b) => {
    const methodOrder = ['get', 'post', 'put', 'delete']
    const methodComparison = methodOrder.indexOf(a.method) - methodOrder.indexOf(b.method)

    if (methodComparison !== 0) {
      return methodComparison
    }

    return a.path.localeCompare(b.path)
  },
}
```

> Note: `method` is the HTTP method of the operation, represented as a lowercase string.

### redirect

**Type:** `(path: string) => string | null | undefined`

Function to handle redirects in the API reference. Receives either:
- The current path with hash if pathRouting is enabled
- The current hash if using hashRouting (default)

```javascript
// Example for hashRouting (default)
{
  redirect: (hash) => hash.replace('#v1/old-path', '#v2/new-path')
}

// Example for pathRouting
{
  redirect: (pathWithHash) => {
    if (pathWithHash.includes('#')) {
      return pathWithHash.replace('/v1/tags/user#operation/get-user', '/v1/tags/user/operation/get-user')
    }
    return null
  }
}
```

## Events
Callback functions that are triggered by user interactions and system events.

### onBeforeRequest

**Type:** `({ request: Request; requestBuilder: RequestFactory }) => void | Promise<void>`

Callback fired before the outbound request is sent from the embedded API client. Mutate **`requestBuilder`** to change method, path, query, headers, body, and related fields. The [`RequestFactory`](https://github.com/scalar/scalar/blob/main/packages/workspace-store/src/request-example/builder/request-factory.ts) shape is available to TypeScript users as `import type { RequestFactory } from '@scalar/workspace-store/request-example'`.

> **Experimental:** `RequestFactory` may change in minor releases; treat its fields as unstable until the API stabilizes.

**`request`** is a fetch API [`Request`](https://developer.mozilla.org/en-US/docs/Web/API/Request) built from the builder for backward compatibility. Using it as the primary way to customize outbound traffic is going to be **deprecated**; prefer **`requestBuilder`**. The API Reference passes both `request` and `requestBuilder` to this callback.

> Note: The `request` here is **not** the object that is sent over the wire; the actual request is rebuilt from `requestBuilder` after this callback runs. If you need the exact outgoing request (for example, to hash a `multipart/form-data` body for request signing), use [`onRequestBuilt`](#onrequestbuilt) instead.

```javascript
{
  onBeforeRequest: ({ requestBuilder }) => {
    requestBuilder.headers.set('X-Custom-Header', 'test')
  }
}
```

#### RequestFactory reference

The `requestBuilder` object exposes the following fields:

| Field | Type | Description |
| --- | --- | --- |
| `baseUrl` | `string` | The base API server URL (may contain placeholders like `{{version}}`). |
| `path.raw` | `string` | The raw path string, e.g. `/users/{userId}/settings`. |
| `path.variables` | `Record<string, string>` | Path variable names and their current values. |
| `method` | `string` | HTTP method (always uppercase). |
| `headers` | [`Headers`](https://developer.mozilla.org/en-US/docs/Web/API/Headers) | Headers to send with the request. Supports `.set()`, `.get()`, `.delete()`, `.append()`. |
| `query` | [`URLSearchParams`](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams) | Query parameters. Supports `.set()`, `.get()`, `.delete()`, `.append()`. |
| `body` | `RequestBody \| null` | The request body payload (`raw`, `formdata`, or `urlencoded`), or `null`. |
| `cookies` | `XScalarCookie[]` | Cookies to include with the request. |
| `security` | `BuildRequestSecurityResult[]` | The resolved security schemes for this request. Each entry has `in` (`"header"`, `"query"`, or `"cookie"`), `name`, `value`, and an optional `format` (`"basic"` or `"bearer"`). |
| `options` | `object` | Advanced options (see below). |

**`options`**

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `disableSecurity` | `boolean` | `false` | When `true`, Scalar skips its built-in security handling entirely. Security headers, query parameters, and cookies from the `security` array are **not** applied automatically, giving you full control. |
| `isElectron` | `boolean` | `false` | Indicates the request runs in an Electron (Node-like) context. |

#### Examples

**Add a custom header**

```javascript
{
  onBeforeRequest: ({ requestBuilder }) => {
    requestBuilder.headers.set('X-Custom-Header', 'my-value')
  }
}
```

**Add a query parameter**

```javascript
{
  onBeforeRequest: ({ requestBuilder }) => {
    requestBuilder.query.set('debug', 'true')
  }
}
```

**Custom auth prefix — disable built-in security and apply your own**

By default, Scalar applies security schemes automatically (e.g. prefixing bearer tokens with `Bearer`). If you need a custom prefix, a different header name, or any other transformation, set `disableSecurity` to `true` and handle the `security` array yourself:

```javascript
{
  onBeforeRequest: ({ requestBuilder, envVariables }) => {
    // Tell Scalar to skip its default security handling
    requestBuilder.options.disableSecurity = true

    // Apply each security scheme with custom logic
    for (const security of requestBuilder.security) {
      const getValue = () => {
        // use replaced header name so {{ env }} placeholders work
        const substitutedValue = replaceEnvVariables(security.value, envVariables)
        if (security.format === 'basic') {
          return `Basic ${btoa(substitutedValue)}-custom-sufix`
        }

        if (security.format === 'bearer') {
          return `MyBearerPrefix <id> ${substitutedValue}`
        }

        return substitutedValue
      }

      const value = getValue()

      // Set the security on the correct place
      if (security.in === 'header') {
        headers.set(name, securityValue)
        return
      }

      if (security.in === 'query') {
        securityQueryParams.set(name, securityValue)
        return
      }

      if (security.in === 'cookie') {
        securityCookies.push({
          name: name,
          value: securityValue,
          isDisabled: false,
        })
      }
    }
  }
}
```

> When `disableSecurity` is `true`, only the security-related headers, query parameters, and cookies are skipped. All other fields on the request (custom headers, path, body, non-security cookies, etc.) are unaffected.

### onDocumentSelect

**Type:** `() => Promise<void> | void`

Triggered when multiple documents are configured and the users switches between them.

### onLoaded

**Type:** `(slug: string) => Promise<void> | void`

Callback that triggers as soon as the references are lazy loaded.

> Note: This must be passed through JavaScript, setting a data attribute will not work.

```javascript
{
  onLoaded: () => {
    console.log('References loaded')
  }
}
```

### onRequestBuilt

**Type:** `({ request: Request; requestBuilder: RequestFactory; envVariables: Record<string, string> }) => void | Promise<void>`

Callback fired after the outbound fetch [`Request`](https://developer.mozilla.org/en-US/docs/Web/API/Request) has been built, right before it is sent from the embedded API client. The `request` is the **exact object handed to fetch**: mutating its headers modifies the outgoing request, and hashing its body produces a hash that matches what the server receives.

This makes it the right hook for request signing. A request rebuilt from the builder would not work for `multipart/form-data` bodies, because every rebuild generates a fresh random multipart boundary.

Use [`onBeforeRequest`](#onbeforerequest) instead when you need to mutate the request builder (method, path, query, body, security); those mutations have no effect in `onRequestBuilt` because the request is already built.

> **Experimental:** This API may change in minor releases.

```javascript
{
  onRequestBuilt: async ({ request }) => {
    // Hash the exact body bytes that are sent over the wire
    const bodyBytes = await request.clone().arrayBuffer()
    const digest = await crypto.subtle.digest('SHA-256', bodyBytes)
    const bodyHashB64 = btoa(String.fromCharCode(...new Uint8Array(digest)))

    // Header mutations apply to the outgoing request
    request.headers.set('X-Body-Hash', bodyHashB64)
  }
}
```

### onResponseReceived

**Type:** `({ response: Response; request: Request }) => Response | void | Promise<Response | void>`

Runs when the embedded API client receives a response, before Scalar processes its body, status, and headers. Return a new `Response` to replace them, or return nothing to keep the current response. The callback receives a clone, so you can read its body to save a token without consuming the response shown in the client.

```javascript
{
  onResponseReceived: async ({ response }) => {
    if (!response.headers.get('content-type')?.includes('application/json')) {
      return
    }

    const data = await response.json()
    const headers = new Headers(response.headers)
    headers.delete('content-length')

    return Response.json({ ...data, additionalField: 'value' }, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }
}
```

Client plugins can use `hooks.responseReceived` with the same return behavior. Plugins run in order, and each receives a clone of the latest response. To change headers, return a new `Response`; mutating the clone and returning nothing leaves the response unchanged.

For streaming responses, avoid `response.text()` or `response.json()` unless the stream is finite. To transform a stream, return a `Response` backed by a stream instead. Post-response scripts continue to receive stream status and headers with an empty body. Hook errors are reported as request failures.

If a hook acquires a stream reader with `response.body.getReader()`, release its lock in a `finally` block with `reader.releaseLock()` before the hook returns or throws. Scalar cannot cancel a discarded clone while its body is locked. A returned streaming response may retain the reader while consuming the stream, but it must release the reader when it finishes or is canceled.

### onRequestSent

**Type:** `(request: string) => void`

Callback function that is triggered when a request is sent through the API client. The function receives the request details as a string.

```javascript
{
  onRequestSent: (request) => {
    console.log('Request sent:', request)
  }
}
```

### onServerChange

**Type:** `(server: string) => void`

The callback receives the selected server URL. When multiple OpenAPI servers share a URL template, the callback uses the selected entry's variable values to resolve its URL.

```javascript
{
  onServerChange: (value: string) => {
    console.log('Server updated:', value)
  }
}
```

### onShowMore

**Type:** `(tagId: string) => void | Promise<void>`

Callback function that is triggered when a user clicks the "Show more" button in the references. The function receives the ID of the tag that was clicked.

```javascript
{
  onShowMore: (tagId) => {
    console.log('Show more clicked for tag:', tagId)
  }
}
```

### onSidebarClick

**Type:** `(href: string) => void | Promise<void>`

Callback function that is triggered when a user clicks on any item in the sidebar. The function receives the href of the clicked item.

```javascript
{
  onSidebarClick: (href) => {
    console.log('Sidebar item clicked:', href)
  }
}
```
