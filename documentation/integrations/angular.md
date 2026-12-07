# API Reference for Angular

Use the standalone `ScalarApiReference` component to render an OpenAPI description in an Angular 22 application. The minimum supported version is Angular 22.0.2.

## Install Scalar

```bash
npm install @scalar/api-reference-angular
```

Add the stylesheet to your application's global CSS, such as `src/styles.css`.

```css
@import '@scalar/api-reference-angular/style.css';
```

## Add a reference page

Put your OpenAPI description in `public/openapi.json` or change the URL below to point to your existing description.

```typescript
// src/app/reference.ts
import { Component } from '@angular/core'
import { ScalarApiReference } from '@scalar/api-reference-angular'

@Component({
  imports: [ScalarApiReference],
  template: '<scalar-api-reference [configuration]="configuration" />',
})
export class Reference {
  protected readonly configuration = { url: '/openapi.json' }
}
```

Add a lazy route to `src/app/app.routes.ts` before any wildcard route.

```typescript
import type { Routes } from '@angular/router'

export const routes: Routes = [
  {
    path: 'reference',
    loadComponent: () => import('./reference').then((module) => module.Reference),
  },
]
```

Run `npx ng serve` and open [the reference at `/reference`](http://localhost:4200/reference). Search for an operation from your OpenAPI description. To send a request, open **Test Request** on an operation your API serves. Scalar sends the request to the selected server in the OpenAPI description.

## Update configuration

Bind a new configuration value to change options at runtime. If you hold the value in an Angular signal, use `configuration.set({ url: '/other-api.json' })` and bind `[configuration]="configuration()"`. See [API Reference configuration](../configuration.md) for options such as themes, authentication, and multiple API descriptions.

## Server-side rendering

Angular renders the page shell on the server. The component loads Scalar in the browser and destroys the reference when the component is removed.
