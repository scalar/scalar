# Localization

The API Reference can render its UI in different languages and writing directions. This localizes the
**interface chrome** — search, navigation, sidebar, schema labels, operation sections, response
examples, developer tools, and action buttons.

> **Note:** This does not translate the content of your OpenAPI document (summaries, descriptions,
> tags, or examples). For localized content, provide a localized OpenAPI document/source.

## Built-in locales

API Reference and API Client ship translations for the following locales. Missing keys fall back to
English (`en`).

* `en` — English
* `ru` — Russian
* `es` — Spanish
* `fr` — French
* `de` — German
* `zh-CN` — Simplified Chinese
* `zh-TW` — Traditional Chinese (Taiwan)
* `ar` — Arabic (renders right-to-left by default)
* `pt` — Portuguese
* `ja` — Japanese

## Configuration

Pass a `localization` object to your [API Reference configuration](configuration.md):

**Type:** `{ locale?: string, direction?: 'ltr' | 'rtl' | 'auto', translations?: object }`

**Default:** `{ locale: 'en', direction: 'ltr' }`

```javascript
{
  localization: {
    locale: 'de',
  },
}
```

### `locale`

The locale used for the built-in UI translations. Regional values are accepted and fall back to the
base language — for example `es-MX` resolves to `es`, and `zh-Hans` resolves to `zh-CN`. Unknown
locales fall back to English. `zh-TW`, including case and underscore variants such as `zh-tw` and
`zh_TW`, selects Traditional Chinese. Other Chinese locale values continue to resolve to `zh-CN`.

### `direction`

The text direction: `'ltr'`, `'rtl'`, or `'auto'`. With `'auto'` (or when omitted) the direction is
derived from the locale, so Arabic and other right-to-left languages render correctly without extra
configuration. Set it explicitly to override.

```javascript
{
  localization: {
    locale: 'ar',
    direction: 'auto', // renders right-to-left
  },
}
```

### `translations`

Override individual labels, or add your own language on top of a built-in locale. Values are merged
with the selected locale and the English fallback, so you only need to specify the keys you want to
change.

```javascript
{
  localization: {
    locale: 'es',
    translations: {
      operation: {
        testRequest: 'Enviar solicitud de prueba',
        responses: 'Respuestas',
      },
    },
  },
}
```


### Loading locales

English is bundled with the API Reference. Every other built-in locale is downloaded on demand, as a small
separate file, the first time it is used. `createApiReference` waits for the configured locale before it
renders, so the interface appears in that language from the first paint, with no English in between.
Server rendering and the Nuxt integration wait for it too.

If you mount the `ApiReference` Vue component yourself, await `loadLocale` before mounting, or the
interface renders in English (with your custom `translations` applied) until the locale arrives. One call
loads the locale for the API Reference, the embedded API Client and the schema labels:

```javascript
import { ApiReference, loadLocale } from '@scalar/api-reference'
import { createApp } from 'vue'

await loadLocale('de')

createApp(ApiReference, {
  configuration: { url: '/openapi.json', localization: { locale: 'de' } },
}).mount('#app')
```

`loadLocale` never rejects. When a locale fails to load, the interface keeps English and tries again
the next time the locale is requested. If you hydrate server-rendered markup yourself, await `loadLocale`
with the same locale first.

## API Client

The embedded API Client accepts overrides under `localization.translations.apiClient`. Pass them to
API Reference alongside your reference translations; they also apply to the client opened by **Test
Request**. Updates to the reference configuration update the client labels, locale, and direction.

The API Client supports the same built-in locales listed above. Setting `localization: { locale: 'de' }`
translates both the reference and its embedded client without custom strings. Overrides merge on top
of the selected language, and regional locale values use the same fallback rules.

```javascript
{
  localization: {
    locale: 'de',
    translations: {
      operation: { testRequest: 'Anfrage testen' },
      apiClient: {
        addressBar: {
          send: 'Senden',
          sendRequest: '{method}-Anfrage an {url} senden',
        },
        requestBlock: {
          authentication: 'Authentifizierung',
          headers: 'Kopfzeilen',
          queryParameters: 'Abfrageparameter',
          requestBody: 'Anfragetext',
        },
        responseBlock: { response: 'Antwort' },
        responseEmpty: { sendRequest: 'Anfrage senden' },
        sectionFilter: { all: 'Alle', headers: 'Kopfzeilen', body: 'Inhalt' },
      },
    },
  },
}
```

Use the same `localization` object in `createApiClientModal({ options: { localization }, ... })` or the
standalone `Operation` component's `options` prop. `modal.updateOptions({ localization })` updates an
existing modal. Custom Vue hosts can call `provideLocalization` from
`@scalar/api-client/features/localization` in their setup function to localize client components in
that subtree.

`ApiClientTranslations`, exported from `@scalar/types/api-reference`, lists the available keys.
The English dictionary is in
[`packages/api-client/src/v2/features/localization/translations.ts`](../packages/api-client/src/v2/features/localization/translations.ts).
The other built-in dictionaries are in
[`packages/api-client/src/v2/features/localization/locales`](../packages/api-client/src/v2/features/localization/locales).
Preserve placeholders such as `{method}`, `{url}`, and `{name}` in translated messages. Translation
values render as text. Request URLs, HTTP methods, MIME types, credentials, and content from your API
description remain unchanged.

### External examples

When an example uses `externalValue`, the response panel, request code sample, and **Test Request**
dialog use the selected locale for download status. Customize the following labels in
`localization.translations`.

- `externalExample.loading` sets the message shown during the download.
- `externalExample.loadFailed` sets the message shown when the download fails.
- `externalExample.retry` sets the retry button label.
- `apiClient.requestBlock.requestLabel` sets the request section heading and accessible name in the
  dialog while the example is loading or has failed to load.

### Unavailable code samples

The status shown when a linked SDK sample is missing follows the selected locale in both API Reference layouts and the API Client. Override `operation.codeSampleUnavailable` for the API Reference or `apiClient.requestCodeSnippet.unavailable` for the API Client in `localization.translations`.

When using the standalone `CodeExample` component or `createCodeExample`, pass `codeSampleUnavailable` to supply localized status text. It defaults to English.

### Code sample region name

A code sample is a keyboard tab stop so it can be scrolled, and it is exposed as a named group so screen readers announce it when it receives focus. Override `operation.codeSample` for the API Reference in `localization.translations` to change the name (the selected client's title is appended, e.g. "Code sample: Shell cURL"). The API Client reuses `apiClient.requestCodeSnippet.codeSnippet`.

When using the standalone `CodeExample` component or `createCodeExample`, pass `codeSampleLabel` to supply a localized name. It defaults to English.

### Request bar and Test Request

In the modern layout, each operation shows its method and path in a bar under its title. The bar has a button that copies the path and a **Test** button that opens the API Client. Customize the following labels in `localization.translations`.

- `operation.test` sets the visible label of the button in the request bar. It shows only when `operation.testRequest` contains it (capitals aside), so the visible label is always part of the accessible name; otherwise the button shows `operation.testRequest`. Translate both together.
- `operation.testRequest` sets the start of that button's accessible name, which the method and path follow, and the visible label of the button in the classic layout.
- `operation.request` sets the title of the request example card.
- `operation.testRequestLoading` sets the status announced while the API Client downloads.
- `operation.testRequestLoadFailed` sets the message shown when the download fails.
- `actions.copyEndpointUrl` sets the label of the button that copies the path.
- `actions.copyEndpointUrlFailed` sets the message shown when the path could not be copied.

When using the standalone `CodeExample` component, pass `title` to show a localized title in the card header in place of the method and the `header` slot. The request example picker then sits beside the title.

### Operation actions

In the modern layout, a row of actions sits beside the request bar of each operation. Its **Open in** menu opens the operation in another app, and the row offers the URL of the MCP server when [`mcp`](configuration.md#mcp) is configured. Customize the following labels in `localization.translations`.

- `actions.openIn` sets the label of the button that opens the menu, and the name of the group of apps in that menu.
- `actions.openInApp` sets the label of one entry of that menu. Preserve the `{app}` placeholder, which becomes the name of the app, e.g. "Open in ChatGPT".
- `actions.preparingMarkdown` sets what **Copy as Markdown** shows and announces while a copy takes a moment, in its tooltip or on the button.
- `mcp.copyUrl` sets the accessible name and tooltip of the button that copies the URL of the MCP server.
- `mcp.copyUrlFailed` sets the message shown when the URL of the MCP server could not be copied.
- `mcp.installIn` sets the label of the menu entry that installs the MCP server in an editor. Preserve the `{app}` placeholder, which becomes the name of the editor, e.g. "Install in Cursor".
- `agent.send` sets the accessible name of the button that sends the question typed into the Ask AI field. The row shows Ask AI when [Agent](configuration.md#agent) is enabled.
