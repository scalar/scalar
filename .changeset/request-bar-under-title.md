---
'@scalar/api-reference': minor
'@scalar/blocks': minor
'@scalar/api-client': minor
'@scalar/types': patch
---

Show an operation's method, path and Test Request button in a request bar under its title in the modern layout. The bar stays in view 12px below the top of the window while the operation scrolls. Its path can be copied with a button that names itself in a tooltip. The bar has the height and the corners of the API Client's address bar, grows into it when the client opens, and takes it back when the client closes. Its button reads "Test" and keeps "Test Request" as the start of its accessible name. A translation that changes `operation.testRequest` but not `operation.test` keeps showing its own label, so the visible label stays part of the accessible name.

The request example card is titled "Request" with the example picker beside the title, Ask AI sits beside Copy as Markdown, and the Test Request button shows the download of the API Client in place of the toast. An operation's external docs link moves below its examples.

The Operation block of `@scalar/blocks` shares this layout, request bar included. Its Test button shows when `onTestRequest` is set, as Test Request did.

`useLazyApiClient` accepts an optional `present` hook around the delayed opening, and `createApiClientModal` an optional `dismiss` hook around closing, which decides when the modal closes. `modalState.hide()` closes the modal without it. New optional translation keys: `operation.request`, `operation.test`, `operation.testRequestLoading`, `operation.testRequestLoadFailed` and `agent.send`.
