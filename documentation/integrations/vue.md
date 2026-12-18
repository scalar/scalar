# API Reference for Vue

## Installation

```bash
npm install @scalar/api-reference
```

## Usage

```vue
<script setup lang="ts">
import { ApiReference } from '@scalar/api-reference'
import '@scalar/api-reference/style.css'
</script>

<template>
  <ApiReference
    :configuration="{
      url: 'https://registry.scalar.com/@scalar/apis/galaxy?format=json',
    }" />
</template>
```

## Using with Tailwind CSS

If your Vue project uses Tailwind CSS v4, you need to set the CSS layer order so that Tailwind's utility classes take priority over Scalar's styles. Add this to the top of your main CSS file:

```css
@layer scalar-base, scalar-theme, scalar-config, theme, base, components, utilities;
@import "tailwindcss";
```

For full details, see [Embedding with CSS Frameworks](../themes.md#embedding-with-css-frameworks).

## Embed with a web component

Use the [web component](./html-js.md#embed-with-a-web-component) for CSS isolation when the host page uses a framework such as Bootstrap. In a Vue app built with Vite, tell the template compiler to recognize `scalar-api-reference` as a custom element.

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag === 'scalar-api-reference',
        },
      },
    }),
  ],
})
```

Load the bundle on the client and use Vue’s `.prop` modifier to pass the configuration object as a DOM property. The bundle includes the element’s stylesheet.

```vue
<script setup>
import { onMounted } from 'vue'

const configuration = {
  url: '/openapi.json',
}

onMounted(async () => {
  await import('@scalar/api-reference/component.js')
})
</script>

<template>
  <scalar-api-reference :configuration.prop="configuration" />
</template>
```

If Vue Router or another host router owns the page URL, set [`urlRouting: false`](../configuration.md#urlrouting) in the Scalar configuration to keep reference navigation from updating the host URL or browser history.
