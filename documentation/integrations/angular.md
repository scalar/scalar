# API Reference for Angular

Add Scalar API Reference to a standalone Angular application with Angular Router. The example uses Angular 22 and the Angular CLI application builder. It works with client-side rendering and Angular server-side rendering (SSR).

## Install Scalar

```bash
npm install @scalar/api-reference
```

Put your OpenAPI description in `public/openapi.json`, or use the URL where your API already serves it.

## Configure the Angular build

In `angular.json`, find your project's `architect.build.options` and add the Scalar stylesheet to the existing `styles` array.

```json
{
  "styles": [
    "src/styles.css",
    {
      "input": "node_modules/@scalar/api-reference/dist/style.css",
      "bundleName": "scalar-reference",
      "inject": false
    }
  ]
}
```

Angular emits `scalar-reference.css` separately so the reference route can load it on demand.

## Create the reference component

Add `src/app/api-reference.ts`:

```typescript
import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  signal,
  viewChild,
  type ElementRef,
} from '@angular/core'

@Component({
  selector: 'app-api-reference',
  template: `
    @if (loadFailed()) {
      <p role="alert">Could not load the API reference. Reload the page to try again.</p>
    }
    <div #mount></div>
  `,
})
export class ApiReference {
  private readonly mount = viewChild.required<ElementRef<HTMLDivElement>>('mount')
  private readonly destroyRef = inject(DestroyRef)
  protected readonly loadFailed = signal(false)

  constructor() {
    afterNextRender(() => {
      void this.mountReference()
    })
  }

  private async mountReference(): Promise<void> {
    const stylesheet = document.createElement('link')
    stylesheet.rel = 'stylesheet'
    stylesheet.href = new URL('scalar-reference.css', document.baseURI).href
    document.head.append(stylesheet)
    this.destroyRef.onDestroy(() => stylesheet.remove())

    try {
      const { createApiReference } = await import('@scalar/api-reference')

      if (this.destroyRef.destroyed) {
        return
      }

      const reference = createApiReference(this.mount().nativeElement, {
        url: new URL('openapi.json', document.baseURI).href,
      })

      this.destroyRef.onDestroy(() => reference.destroy())
    } catch (error) {
      stylesheet.remove()
      if (!this.destroyRef.destroyed) {
        this.loadFailed.set(true)
        console.error('Could not mount Scalar API Reference', error)
      }
    }
  }
}
```

`afterNextRender` runs in the browser. With SSR, Angular renders the page shell with an empty mount element, and Scalar renders the reference when the browser runs JavaScript. Loading the stylesheet here also keeps it out of Angular's server-side critical CSS inlining. `DestroyRef` removes the reference and its stylesheet when you leave the route.

## Add the route

Add the `/reference` route to `src/app/app.routes.ts`. Place it before any wildcard route.

```typescript
import type { Routes } from '@angular/router'

export const routes: Routes = [
  {
    path: 'reference',
    loadComponent: () => import('./api-reference').then((module) => module.ApiReference),
  },
]
```

Run `npx ng serve` and open [the reference at `/reference`](http://localhost:4200/reference). Search for an operation from your OpenAPI description. To send a request, open **Test Request** on an operation that your API already serves. Scalar sends the request to the selected server in the OpenAPI description.

For a quick rendering check, you can set `url` to the [Scalar Galaxy example](https://registry.scalar.com/@scalar/apis/galaxy?format=json). If you use an API description or API on another origin, configure CORS on that server to allow requests from your Angular app.

See [API Reference configuration](../configuration.md) for options such as themes, authentication, and multiple API descriptions.
