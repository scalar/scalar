---
'@scalar/api-reference': minor
'@scalar/blocks': minor
'@scalar/api-client': minor
'@scalar/types': patch
---

Show an operation's method, path and Test Request button in a request bar under its title in the modern layout. The bar stays in view 12px below the top of the window while the operation scrolls. A long path stays on one line and runs on to the Test button, scrolling sideways without a scrollbar and fading out at the end that has more to show, as in the API Client's address bar. Its path can be copied with a button that comes over the end of the path on hover, names itself in a tooltip and, in an API reference, says when the copy fails. The bar has the height and the corners of the API Client's address bar, grows into it when the client opens, stays off the page while the client is open, and takes it back when the client closes. Its button reads "Test" and keeps "Test Request" as the start of its accessible name. A translation that changes `operation.testRequest` but not `operation.test` keeps showing its own label, so the visible label stays part of the accessible name. A label too long to fit beside the path puts the button on a line of its own under it, as wide as the bar.

The request example card is titled "Request" with the example picker beside the title, Ask AI sits beside Copy as Markdown, and the Test Request button shows the download of the API Client in place of the toast. In the classic layout, a collapsed operation keeps that button in its header until the download is over. An operation's external docs link moves below its examples.

The Operation block of `@scalar/blocks` shares this layout, request bar included. Its Test button shows when `onTestRequest` is set, as Test Request did. Set `--scalar-custom-header-height` to the height of a fixed or sticky page header to keep the bar, the row of actions and the examples below it.

`useLazyApiClient` accepts an optional `present` hook around the delayed opening, and `createApiClientModal` an optional `dismiss` hook around closing, which decides when the modal closes. `modalState.hide()` closes the modal without it. New optional translation keys: `operation.request`, `operation.test`, `operation.testRequestLoading`, `operation.testRequestLoadFailed`, `actions.copyEndpointUrlFailed` and `agent.send`.
