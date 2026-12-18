import { DEFAULT_MODELS_SECTION_LABEL } from '@scalar/types/api-reference'
import type {
  AvailableClient,
  ClientId,
  DefaultHttpClientId,
  HttpClientPattern,
  TargetId,
} from '@scalar/types/snippetz'
import {
  type LiteralSchema,
  any,
  array,
  boolean,
  coerce,
  evaluate,
  fn,
  intersection,
  literal,
  number,
  object,
  optional,
  record,
  string,
  union,
} from '@scalar/validation'

import { apiReferencePluginSchema } from '@/api-reference/api-reference-plugin'

import { baseConfigurationSchema } from './base-configuration'
import { sourceConfigurationSchema } from './source-configuration'

export const apiReferenceConfigurationSchema = intersection([
  baseConfigurationSchema,
  sourceConfigurationSchema,
  object({
    layout: union([literal('modern'), literal('classic')], {
      typeComment: 'The layout to use for the references',
    }),
    proxy: optional(string(), {
      typeComment: '@deprecated Use proxyUrl instead',
    }),
    fetch: optional(fn<typeof fetch>(), {
      typeComment: '@deprecated Use `customFetch` instead.',
    }),
    customFetch: optional(fn<typeof fetch>(), {
      typeComment:
        "Custom fetch function used both when loading the OpenAPI document and when sending requests from the API client. Can be used to add custom headers, attach credentials (for example `credentials: 'include'`), handle auth, etc.",
    }),
    plugins: optional(array(apiReferencePluginSchema), {
      typeComment: 'Plugins for the API reference',
    }),
    pluginUrls: optional(array(string()), {
      typeComment:
        "URLs of ESM modules that provide additional plugins for the API reference. Paths starting with `/`, `./`, or `../` and unprefixed `.js` or `.mjs` paths resolve against the page's base URL. The browser resolves other bare specifiers through the page's import map. Each module is loaded with a dynamic `import()` before the API reference mounts, and its default export is registered as a plugin. Unlike `plugins`, this option is JSON-serializable, so integrations that pass their configuration as JSON can load plugins without replacing the whole bundle. Only supported by the standalone browser build (`Scalar.createApiReference`).",
    }),
    isEditable: boolean({
      default: false,
      typeComment: 'Allows the user to inject an editor for the spec',
    }),
    hideModels: boolean({
      default: false,
      typeComment: 'Hide schema models and reusable AsyncAPI messages from the sidebar, search, and content.',
    }),
    hideModelNames: boolean({
      default: false,
      typeComment:
        'Show structural types instead of model names in schema type labels and operation headings. Model section headings and composition selector labels keep their names.',
    }),
    modelsSectionLabel: optional(union([literal('Models'), literal('Schemas'), string()]), {
      typeComment:
        'Label for the components.schemas section in the sidebar, content, and search. Use `Schemas` for OpenAPI terminology.',
    }),
    localization: optional(
      object({
        locale: optional(string()),
        // `auto` is listed first so that coerce falls back to it for invalid input,
        // matching the `.catch('auto')` behavior of the Zod schema in @scalar/types.
        direction: optional(union([literal('auto'), literal('ltr'), literal('rtl')])),
        translations: optional(record(string(), any())),
      }),
      {
        typeComment:
          'API Reference UI localization. Select a built-in locale, override labels, and control LTR/RTL rendering.',
      },
    ),
    documentDownloadType: union(
      [literal('both'), literal('yaml'), literal('json'), literal('direct'), literal('none')],
      {
        typeComment: 'Sets the file type of the document to download, set to `none` to hide the download button',
      },
    ),
    hideDownloadButton: optional(boolean(), {
      typeComment: "@deprecated Use `documentDownloadType: 'none'` instead",
    }),
    hideTestRequestButton: boolean({
      default: false,
      typeComment: 'Whether to show the "Test Request" button',
    }),
    hideOpenInAiLinks: boolean({
      default: false,
      typeComment: 'Hide third-party AI links in the operation’s Open in menu.',
    }),
    hideSearch: boolean({
      default: false,
      typeComment: 'Whether to show the sidebar search bar',
    }),
    showExtensions: optional(array(string()), {
      typeComment:
        'Extension keys to display on operations, parameters, response headers, and schema fields. Keys must start with x-. Custom plugin components take precedence.',
    }),
    showOperationId: boolean({
      default: false,
      typeComment: 'Whether to show the operationId',
    }),
    showBadgesInSidebar: boolean({
      default: false,
      typeComment: 'Whether to show the x-badges of operations, webhooks, tags, tag groups and models in the sidebar',
    }),
    darkMode: optional(boolean(), {
      typeComment: 'Whether dark mode is on or off initially (light mode)',
    }),
    forceDarkModeState: optional(union([literal('dark'), literal('light')]), {
      typeComment: 'forceDarkModeState makes it always this state no matter what',
    }),
    hideDarkModeToggle: boolean({
      default: false,
      typeComment: 'Whether to show the dark mode toggle',
    }),
    metaData: optional(any(), {
      typeComment:
        'If used, passed data will be added to the HTML header. @see https://unhead.unjs.io/usage/composables/use-seo-meta',
    }),
    favicon: optional(string(), {
      typeComment: 'Path to a favicon image',
    }),
    httpClients: optional(array(string() as unknown as LiteralSchema<HttpClientPattern>), {
      typeComment:
        'Built-in HTTP clients available in code sample pickers. Use a client ID such as `node/undici` or a target wildcard such as `shell/*`. Omit to use the existing client list, or pass `[]` to hide all built-in clients. `hiddenClients` still applies.',
    }),
    hiddenClients: optional(
      // The client/target names stay permissive strings at runtime, so `coerce` leaves unknown
      // values untouched (a real union would rewrite them to the first literal). The casts only
      // tighten the type so config authors get autocomplete on the known ids.
      union([
        record(string(), union([boolean(), array(string() as unknown as LiteralSchema<ClientId<TargetId>>)])),
        array(string() as unknown as LiteralSchema<TargetId | ClientId<TargetId> | AvailableClient>),
        literal(true),
      ]),
      {
        typeComment:
          'List of httpsnippet clients to hide from the clients menu. By default hides Unirest, pass `[]` to show all clients',
      },
    ),
    featuredClients: optional(array(string() as unknown as LiteralSchema<AvailableClient>), {
      typeComment:
        'Clients shown as tabs in the "Client Libraries" block, in order. The rest stay available in the "More" menu',
    }),
    persistSelectedClient: boolean({
      default: true,
      typeComment: 'Whether to save and restore the selected code sample client using local storage. @default true',
    }),
    showDefaultClientsWithSdkInstallation: optional(boolean(), {
      typeComment:
        'Show built-in HTTP clients alongside `x-scalar-sdk-installation` tabs in the introduction. Defaults to false',
    }),
    defaultHttpClient: optional(
      // Client IDs and keys stay permissive strings at runtime, so `coerce` leaves an unknown value
      // untouched (a union of literal client names would rewrite it). The cast only tightens
      // the type, so config authors get autocomplete and an error on typos like the display
      // title 'Fetch' (the client id is the lowercase 'fetch'). The custom branch widens
      // the inferred type only; the first branch already accepts custom keys at runtime.
      union([
        string() as unknown as LiteralSchema<DefaultHttpClientId>,
        object({
          targetKey: string() as unknown as LiteralSchema<TargetId>,
          clientKey: string() as unknown as LiteralSchema<ClientId<TargetId>>,
        }),
        object({
          targetKey: literal('custom'),
          clientKey: string(),
        }),
      ]),
      {
        typeComment: 'The default code sample client, as a client ID or a target/client object',
      },
    ),
    multipartNaming: optional(literal('indexed-dot'), {
      typeComment: 'Use indexed dotted names for nested multipart and URL-encoded form fields.',
    }),
    defaultRequestBodyView: optional(union([literal('form'), literal('raw')]), {
      typeComment: 'Initial view for the request body editor with structured (JSON/YAML) bodies',
    }),
    customCss: optional(string(), {
      typeComment: 'Custom CSS to be added to the page',
    }),
    onServerChange: optional(fn<(input: string) => void>(), {
      typeComment: 'onServerChange is fired on selected server change',
    }),
    onDocumentSelect: optional(fn<() => void>(), {
      typeComment: 'onDocumentSelect is fired when the config is selected',
    }),
    onLoaded: optional(fn<(slug: string) => Promise<void> | void>(), {
      typeComment: 'Callback fired when the reference is fully loaded',
    }),
    onBeforeRequest: optional(
      fn<
        (input: {
          request: Request
          requestBuilder: unknown
          envVariables: Record<string, string>
        }) => Promise<void> | void
      >(),
      {
        typeComment:
          'Fired before the outbound request is built; callback receives a mutable request builder. Experimental API.',
      },
    ),
    onRequestBuilt: optional(
      fn<
        (input: {
          request: Request
          requestBuilder: unknown
          envVariables: Record<string, string>
        }) => Promise<void> | void
      >(),
      {
        typeComment:
          'Fired right before the outbound request is sent; callback receives the exact fetch Request that goes over the wire. Experimental API.',
      },
    ),
    onResponseReceived: optional(
      fn<(input: { response: Response; request: Request }) => Response | void | Promise<Response | void>>(),
      {
        typeComment: 'Fired before response processing. Return a Response to replace it, or nothing to keep it.',
      },
    ),
    onShowMore: optional(fn<(tagId: string) => Promise<void> | void>(), {
      typeComment: 'onShowMore is fired when the user clicks the "Show more" button on the references',
    }),
    onSidebarClick: optional(fn<(href: string) => Promise<void> | void>(), {
      typeComment: 'onSidebarClick is fired when the user clicks on a sidebar item',
    }),
    urlRouting: optional(boolean(), {
      typeComment:
        'Sync navigation with the browser URL. Set to false for embedded references that must leave the host URL and history alone. Defaults to true.',
    }),
    pathRouting: optional(
      object({
        basePath: string(),
      }),
      {
        typeComment: 'Route using paths instead of hashes, your server MUST support this. @experimental',
      },
    ),
    mcp: optional(
      object({
        name: optional(string(), {
          typeComment: 'Display name for the MCP server',
        }),
        url: optional(string(), {
          typeComment: 'URL of the MCP server',
        }),
        disabled: optional(boolean(), {
          typeComment: 'When true, disables the MCP integration',
        }),
      }),
      {
        typeComment:
          'MCP (Model Context Protocol) configuration. When provided, enables MCP integration with the given name and url.',
      },
    ),
    generateHeadingSlug: optional(fn<(input: { slug?: string }) => string>(), {
      typeComment: 'Customize the heading portion of the hash',
    }),
    generateModelSlug: optional(fn<(input: { name?: string }) => string>(), {
      typeComment: 'Customize the model portion of the hash',
    }),
    generateTagSlug: optional(fn<(input: { name?: string }) => string>(), {
      typeComment: 'Customize the tag portion of the hash',
    }),
    generateOperationSlug: optional(
      fn<(input: { path: string; operationId?: string; method: string; summary?: string }) => string>(),
      {
        typeComment: 'Customize the operation portion of the hash',
      },
    ),
    generateWebhookSlug: optional(fn<(input: { name: string; method?: string }) => string>(), {
      typeComment: 'Customize the webhook portion of the hash',
    }),
    setPageTitle: optional(fn<(input: { title: string; document: { title: string; slug: string } }) => string>(), {
      typeComment: 'Customize the browser tab title for the section currently in view',
    }),
    redirect: optional(fn<(input: string) => string | null | undefined>(), {
      typeComment:
        'To handle redirects, pass a function that receives the current path/hash and passes that to history.replaceState',
    }),
    withDefaultFonts: boolean({
      default: true,
      typeComment:
        '@deprecated Scalar uses the system font stack and no longer loads web fonts, so this option has no effect.',
    }),
    defaultOpenFirstTag: boolean({
      default: true,
      typeComment: 'Whether to expand the first tag in the sidebar when no specific URL target is present',
    }),
    defaultOpenAllTags: boolean({
      default: false,
      typeComment: 'Whether to expand all tags by default. Warning: this can cause performance issues on big documents',
    }),
    expandAllModelSections: boolean({
      default: false,
      typeComment:
        'Whether to expand all models by default. Warning: this can cause performance issues on big documents',
    }),
    expandAllParameters: boolean({
      default: true,
      typeComment: 'Whether to show parameter details by default. Set to false to collapse each parameter.',
    }),
    expandAllResponses: boolean({
      default: false,
      typeComment:
        'Whether to expand all responses by default. Warning: this can cause performance issues on big documents',
    }),
    expandAllSchemaProperties: boolean({
      default: false,
      typeComment:
        'Whether to expand all nested schema properties by default. Each row keeps its own disclosure control, so nested sections can still be collapsed manually. Warning: this can cause performance issues on big documents',
    }),
    maxVisibleRequestBodyProperties: evaluate(
      (value): number => (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 12),
      number({
        default: 12,
        typeComment:
          'Maximum initially visible top-level request body properties. Defaults to 12; 0 shows all without expanding nested properties.',
      }),
    ),
    tagsSorter: optional(union([literal('alpha'), fn<(a: any, b: any) => number>()]), {
      typeComment: 'Function to sort tags',
    }),
    operationsSorter: optional(union([literal('alpha'), literal('method'), fn<(a: any, b: any) => number>()]), {
      typeComment: 'Function to sort operations',
    }),
    orderSchemaPropertiesBy: union([literal('alpha'), literal('preserve')], {
      typeComment: 'Order the schema properties by',
    }),
    schemaKeyboardNav: boolean({
      default: false,
      typeComment:
        'Arrow-key navigation over the schema disclosure toggles (APG tree bindings). Off until screen-reader interaction questions are settled',
    }),
    orderRequiredPropertiesFirst: boolean({
      default: true,
      typeComment: 'Sort the schema properties by required ones first',
    }),
  }),
])

const OLD_PROXY_URL = 'https://api.scalar.com/request-proxy'
const NEW_PROXY_URL = 'https://proxy.scalar.com'

export const apiReferenceConfigurationWithSourceSchema = (rawInput: unknown) => {
  const parsed = coerce(apiReferenceConfigurationSchema, rawInput)
  // Migration removes the deprecated field from this same configuration object.
  const input: Omit<typeof parsed, 'showToolbar'> & Partial<Pick<typeof parsed, 'showToolbar'>> = parsed

  if (input.hideDownloadButton) {
    console.warn(
      `[DEPRECATED] You're using the deprecated 'hideDownloadButton' attribute. Use 'documentDownloadType: 'none'' instead.`,
    )

    input.documentDownloadType = 'none'
  }

  if (input.spec?.url) {
    console.warn(
      `[DEPRECATED] You're using the deprecated 'spec.url' attribute. Remove the spec prefix and move the 'url' attribute to the top level.`,
    )

    input.url = input.spec.url
    delete input.spec
  }

  if (input.spec?.content) {
    console.warn(
      `[DEPRECATED] You're using the deprecated 'spec.content' attribute. Remove the spec prefix and move the 'content' attribute to the top level.`,
    )

    input.content = input.spec.content
    delete input.spec
  }

  if (input.proxy) {
    console.warn(`[DEPRECATED] You're using the deprecated 'proxy' attribute. Use 'proxyUrl' instead.`)

    if (!input.proxyUrl) {
      input.proxyUrl = input.proxy
    }

    delete input.proxy
  }

  if (input.fetch) {
    console.warn(`[DEPRECATED] You're using the deprecated 'fetch' attribute. Use 'customFetch' instead.`)

    if (!input.customFetch) {
      input.customFetch = input.fetch
    }

    delete input.fetch
  }

  if (input.proxyUrl === OLD_PROXY_URL) {
    console.warn(`[DEPRECATED] Warning: configuration.proxyUrl points to our old proxy (${OLD_PROXY_URL}).`)
    console.warn(`[DEPRECATED] We are overwriting the value and use the new proxy URL (${NEW_PROXY_URL}) instead.`)
    console.warn(
      `[DEPRECATED] Action Required: You should manually update your configuration to use the new URL (${NEW_PROXY_URL}). Read more: https://github.com/scalar/scalar`,
    )

    input.proxyUrl = NEW_PROXY_URL
  }

  if (input.showToolbar && input.showToolbar !== 'localhost') {
    console.warn(`[DEPRECATED] You're using the deprecated 'showToolbar' attribute. Use 'showDeveloperTools' instead.`)

    input.showDeveloperTools = input.showToolbar

    delete input.showToolbar
  }

  input.modelsSectionLabel ??= DEFAULT_MODELS_SECTION_LABEL

  return input
}
