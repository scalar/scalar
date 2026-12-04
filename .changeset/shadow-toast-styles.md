---
"@scalar/use-toasts": minor
---

Toasts are styled inside a shadow root. `ScalarToasts` now adds its styles to the root it renders into when it mounts, instead of the package adding them to the document head on import. If you render vue-sonner's `Toaster` yourself, import `vue-sonner/style.css`.
