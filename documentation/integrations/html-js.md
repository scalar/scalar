# API Reference with HTML/JS

To get started, load the ESM build from our CDN in a simple HTML file. No package installation or build step is required.

```html
<!doctype html>
<html lang="en">
  <head>
    <title>API Reference</title>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1" />
  </head>

  <body>
    <div id="app"></div>

    <script type="module">
      import { createApiReference } from 'https://cdn.jsdelivr.net/npm/@scalar/api-reference/esm.js'

      createApiReference('#app', {
        // The URL of the OpenAPI document
        url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
        // Avoid CORS issues
        proxyUrl: 'https://proxy.scalar.com',
      })
    </script>
  </body>
</html>
```

This renders our `@scalar/galaxy` OpenAPI example, using the latest version of `@scalar/api-reference`.

## Embed with a web component

Use `<scalar-api-reference>` to embed the API reference on a page with global styles such as Bootstrap. The component bundles its own stylesheet and renders inside a shadow root.

```html
<scalar-api-reference></scalar-api-reference>
<script>
  document.querySelector('scalar-api-reference').configuration = {
    url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
  }
</script>
<script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference/dist/webComponent/component.js"></script>
```

Mount one `<scalar-api-reference>` per page. Assign the options to the element’s JavaScript `configuration` property, either before or after the bundle loads. Reassign the property to update the options. HTML attributes such as `configuration` and `url` are unsupported.

Put CSS that targets the reference in `configuration.customCss`. It renders inside the shadow root, where `:root` and `body` match nothing, so set `--scalar-*` variables on `:host` and color variables on `.light-mode` and `.dark-mode`. Page CSS can set variables other than colors on the element itself, for example `scalar-api-reference { --scalar-font: Georgia; }`, but not on `:root`. Inherited text styles such as `font-size` and `text-align` start from the browser defaults instead of the page’s. To keep one from the page, set it on the element, for example `scalar-api-reference { font-size: inherit; }`.

If you use a bundler, import `@scalar/api-reference/component.js` on the client to register the element. See the [Vue setup](./vue.md#embed-with-a-web-component) for Vue template configuration.

## Configuration

Check out the [Configuration](../configuration.md) page to learn more about customizing your API reference.

## Content Security Policy (CSP)

If your page enforces a strict [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP), the inline initialization script needs a nonce or a hash unless you allow `unsafe-inline`.

To authorize the inline module without `unsafe-inline`, generate a per-request nonce and put it on the module script. Allow `https://cdn.jsdelivr.net` in `script-src` so the browser can load the imported module and its chunks:

```html
<head>
  <!-- The reference also injects styles at runtime; this lets them carry the same nonce -->
  <meta property="csp-nonce" content="r4nd0m" />
</head>
<body>
  <div id="app"></div>

  <!-- script-src 'nonce-r4nd0m' https://cdn.jsdelivr.net — no unsafe-inline, no unsafe-eval -->
  <script type="module" nonce="r4nd0m">
    import { createApiReference } from 'https://cdn.jsdelivr.net/npm/@scalar/api-reference/esm.js'

    createApiReference('#app', {
      url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
    })
  </script>
</body>
```

> [!NOTE]
> **`style-src` still needs `'unsafe-inline'`.** The reference renders inline `style="…"` attributes, and a CSP nonce can never authorize inline style attributes — only `<script>`, `<style>` and `<link>` elements. So a strict, nonce-only `style-src` is not possible today; keep `style-src 'unsafe-inline'`. The win here is `script-src`, which can stay fully strict.

If you render the HTML through one of our server integrations (Next.js, Express, Fastify, NestJS, Hono, SvelteKit, Astro), pass a `nonce` to the configuration and the script tags and meta tag are added for you.

## Version

It's recommended to use the latest version from jsdelivr. You'll get continuous updates, fixes and other improvements and that's also the one we're testing and monitoring continuously.

If you really want to stick to a specific version, that's possible, too. You can just add the version to the URL of the script:

```html
<script type="module">
  import { createApiReference } from 'https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.69.2/esm.js'

  createApiReference('#app', {
    url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
  })
</script>
```

## JavaScript API

The HTML sample above showed how to integrate Scalar using automatic mounting and an ID selector. The following examples use `createApiReference` imported in that module script.

### Automatic Mounting

```typescript
createApiReference('#app', {
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
})
```

### Manual Mounting

```typescript
const app = createApiReference({
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
})

// Mounting
app.mount('#app')
```

By the way, you don't have to pass a string. You can pass a HTML element:

```typescript
const element = document.getElementById('app')

app.mount(element)
```

### Update the Configuration

```typescript
const app = createApiReference('#app', {
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
})

// Updating the configuration
app.updateConfiguration({
  url: 'https://petstore.swagger.io/v2/swagger.json',
})
```

### Unmount

```typescript
const app = createApiReference('#app', {
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
})

app.destroy()
```

### Using a Bundler

If your project uses a bundler, install `@scalar/api-reference` and import `createApiReference` from the package instead of the CDN URL:

```typescript
import { createApiReference } from '@scalar/api-reference'

createApiReference('#app', {
  url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
})
```
