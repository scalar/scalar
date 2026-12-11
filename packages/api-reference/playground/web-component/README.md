# API reference web component playground

Build from the repository root and start the playground.

```sh
pnpm turbo --filter @scalar/api-reference... build
pnpm --filter @scalar/api-reference playground:component
```

- [Custom element](http://localhost:3173/playground/web-component/api-reference-leaky-component.html) shows how the reference keeps its button styles inside a shadow root.
- [Standalone comparison](http://localhost:3173/playground/web-component/api-reference-leaky-standalone.html) shows how the same host rule, `button { background: red !important; }`, turns the reference buttons red.
- [Vue and Bootstrap](http://localhost:3173/playground/web-component/vue-bootstrap.html) loads Vue 3 and Bootstrap 5 alongside the local component bundle. Try Search and Test Request alongside the host controls.
