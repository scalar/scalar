import type { AvailableClient, ClientId, DefaultHttpClientId, HttpClientPattern, TargetId } from '../snippetz'
import { z } from '../zod'
import { apiReferencePluginSchema } from './api-reference-plugin'
import type { AuthenticationConfiguration } from './authentication-configuration'
import { NEW_PROXY_URL, OLD_PROXY_URL, baseConfigurationSchema } from './base-configuration'
import { type SourceConfiguration, sourceConfigurationSchema } from './source-configuration'
import type { ApiReferenceLocalization } from './types'
import { DEFAULT_MODELS_SECTION_LABEL } from './types'

// Zod Schemas don't work well with async functions, so we use a custom type instead.
const fetchLikeSchema = z.custom<(input: string | URL | Request, init?: RequestInit) => Promise<Response>>()

const apiReferenceLocalizationSchema = z
  .object({
    locale: z.string().optional(),
    direction: z.enum(['ltr', 'rtl', 'auto']).optional().catch('auto'),
    translations: z.record(z.string(), z.unknown()).optional(),
  })
  .optional() as z.ZodType<ApiReferenceLocalization | undefined>

/**
 * Standard configuration for the Api Reference.
 *
 * This is used internally to the configure the applications and does not include the sources.
 *
 * Sources should only be specified in the user facing configurations.
 *
 * In the the future it is likely sources will be removed completely from the configuration and instead
 * specified through a separate addDocument interface.
 */
export const apiReferenceConfigurationSchema = baseConfigurationSchema.extend({
  /**
   * The layout to use for the references
   * @default 'modern'
   */
  layout: z.enum(['modern', 'classic']).optional().default('modern').catch('modern'),
  /**
   * URL to a request proxy for the API client
   * @deprecated Use proxyUrl instead
   */
  proxy: z.string().optional(),
  /**
   * Custom fetch function for custom logic
   *
   * Can be used to add custom headers, handle auth, etc.
   *
   * @deprecated Use `customFetch` instead.
   */
  fetch: fetchLikeSchema.optional(),
  /**
   * Custom fetch function used both when loading the OpenAPI document and when sending requests from the API client.
   *
   * Can be used to add custom headers, attach credentials (for example `credentials: 'include'`), handle auth, etc.
   */
  customFetch: fetchLikeSchema.optional(),
  /**
   * Plugins for the API reference
   */
  plugins: z.array(apiReferencePluginSchema).optional(),
  /**
   * URLs of ESM modules that provide additional plugins for the API reference.
   *
   * Each module is loaded with a dynamic `import()` before the API reference mounts, and its
   * default export is registered as a plugin (the same shape as the `plugins` entries).
   *
   * Unlike `plugins`, this option is JSON-serializable, so integrations that pass their
   * configuration as JSON — for example the Docker container or Scalar for Aspire — can load
   * plugins without replacing the whole bundle.
   *
   * Note: This is only supported by the standalone browser build (`Scalar.createApiReference`).
   * When you render the `ApiReference` component yourself, import the plugin and pass it via
   * `plugins` instead.
   *
   * @example ['https://cdn.jsdelivr.net/npm/@example/scalar-plugin/dist/plugin.js']
   */
  pluginUrls: z.array(z.string()).optional(),
  /**
   * Allows the user to inject an editor for the spec
   * @default false
   */
  isEditable: z.boolean().optional().default(false).catch(false),
  /**
   * Hide schema models and reusable AsyncAPI messages from the sidebar, search, and content.
   * @default false
   */
  hideModels: z.boolean().optional().default(false).catch(false),
  /**
   * Show structural types instead of model names in schema type labels and operation headings.
   * Model section headings and composition selector labels keep their names.
   * @default false
   */
  hideModelNames: z.boolean().optional().default(false).catch(false),
  /**
   * Label for the components.schemas section in the sidebar, content, and search.
   * Use `Schemas` for OpenAPI terminology; `Models` is the historical default.
   * @default 'Models'
   */
  modelsSectionLabel: z
    .union([z.literal('Models'), z.literal('Schemas'), z.string()])
    .optional()
    .default(DEFAULT_MODELS_SECTION_LABEL)
    .catch(DEFAULT_MODELS_SECTION_LABEL),
  /**
   * API Reference UI localization configuration.
   *
   * Use `locale` to select one of the built-in locale packs, `translations` to override UI labels,
   * and `direction` to control LTR/RTL rendering.
   */
  localization: apiReferenceLocalizationSchema,
  /**
   * Sets the file type of the document to download, set to `none` to hide the download button
   * @default 'both'
   */
  documentDownloadType: z.enum(['yaml', 'json', 'both', 'direct', 'none']).optional().default('both').catch('both'),
  /**
   * Whether to show the "Download OpenAPI Document" button
   * @default false
   * @deprecated Use `documentDownloadType: 'none'` instead
   */
  hideDownloadButton: z.boolean().optional(),
  /**
   * Whether to show the "Test Request" button
   * @default false
   */
  hideTestRequestButton: z.boolean().optional().default(false).catch(false),
  /**
   * Hide third-party AI links in the operation’s Open in menu.
   * @default false
   */
  hideOpenInAiLinks: z.boolean().optional().default(false).catch(false),
  /**
   * Whether to show the sidebar search bar
   * @default false
   */
  hideSearch: z.boolean().optional().default(false).catch(false),
  /**
   * Whether to show the operationId
   *
   * @default false
   */
  showOperationId: z.boolean().optional().default(false).catch(false),
  /**
   * Whether to show the `x-badges` of operations, webhooks, tags, tag groups and models in the sidebar
   *
   * @default false
   */
  showBadgesInSidebar: z.boolean().optional().default(false).catch(false),
  /** Extension keys to display on operations, parameters, response headers, and schema fields. Custom plugin components take precedence. */
  showExtensions: z.array(z.string().regex(/^x-/)).optional(),
  /** Whether dark mode is on or off initially (light mode) */
  darkMode: z.boolean().optional(),
  /** forceDarkModeState makes it always this state no matter what */
  forceDarkModeState: z.enum(['dark', 'light']).optional(),
  /**
   * Whether to show the dark mode toggle
   * @default false
   */
  hideDarkModeToggle: z.boolean().optional().default(false).catch(false),
  /**
   * If used, passed data will be added to the HTML header
   * @see https://unhead.unjs.io/usage/composables/use-seo-meta
   */
  metaData: z.any().optional(), // Using any for UseSeoMetaInput since it's an external type
  /**
   * Path to a favicon image
   * @default undefined
   * @example '/favicon.svg'
   */
  favicon: z.string().optional(),
  /**
   * Built-in HTTP clients available in code sample pickers.
   * Use a client ID such as `node/undici` or a target wildcard such as `shell/*`.
   * Omit to use the existing client list, or pass `[]` to hide all built-in clients.
   * `hiddenClients` still applies.
   */
  httpClients: z.array(z.custom<HttpClientPattern>((value) => typeof value === 'string')).optional(),
  /**
   * List of httpsnippet clients to hide from the clients menu
   * By default hides Unirest, pass `[]` to show all clients
   */
  hiddenClients: z
    .union([
      z.record(z.string(), z.union([z.boolean(), z.array(z.custom<ClientId<TargetId>>())])),
      z.array(z.custom<TargetId | ClientId<TargetId> | AvailableClient>()),
      z.literal(true),
    ])
    .optional(),
  /**
   * Whether to save and restore the selected code sample client using local storage.
   * @default true
   */
  persistSelectedClient: z.boolean().optional().default(true).catch(true),
  /** The default code sample client, as a client ID or a target/client object. */
  // The custom branch widens the inferred type only; the permissive first branch
  // already accepts custom keys at runtime.
  defaultHttpClient: z
    .union([
      z.custom<DefaultHttpClientId>((value) => typeof value === 'string'),
      z.object({
        targetKey: z.custom<TargetId>(),
        clientKey: z.custom<ClientId<TargetId>>(),
      }),
      z.object({
        targetKey: z.literal('custom'),
        clientKey: z.string(),
      }),
    ])
    .optional(),
  /**
   * Clients shown as tabs in the "Client Libraries" block, in order. The rest stay available in the "More" menu.
   * Entries are full client ids such as `'node/fetch'`.
   *
   * Unknown or hidden clients are skipped.
   */
  featuredClients: z.array(z.custom<AvailableClient>()).optional(),
  /**
   * Show built-in HTTP clients alongside `x-scalar-sdk-installation` tabs in the introduction.
   * @default false
   */
  showDefaultClientsWithSdkInstallation: z.boolean().optional(),
  /**
   * Initial view for the request body editor with structured (JSON/YAML) bodies.
   *
   * Use `form` to open the schema-driven form view by default, or `raw` for the code editor.
   * When a body cannot be shown as a form, Scalar falls back to `raw`. A document can override
   * this per source with the `x-scalar-default-request-body-view` extension.
   *
   * @default 'raw'
   */
  defaultRequestBodyView: z.enum(['form', 'raw']).optional(),
  /** Use indexed dotted names for nested multipart form fields. */
  multipartNaming: z.literal('indexed-dot').optional(),
  /** Custom CSS to be added to the page */
  customCss: z.string().optional(),
  /** onServerChange is fired on selected server change */
  onServerChange: z
    .function({
      input: [z.string()],
      output: z.void(),
    })
    .optional(),
  /** onDocumentSelect is fired when the config is selected */
  onDocumentSelect: z
    .function({
      input: [],
      // Why no output? https://github.com/scalar/scalar/pull/7047
      // output: z.union([z.void(), z.promise(z.void())]),
    })
    .optional() as z.ZodType<(() => Promise<void> | void) | undefined>,
  /** Callback fired when the reference is fully loaded */
  onLoaded: z.function().optional() as z.ZodType<((slug: string) => Promise<void> | void) | undefined>,
  /** Fired before the outbound request is built; callback receives a mutable request builder (RequestFactory). Experimental API. */
  onBeforeRequest: z
    .function({
      input: [
        z.object({
          request: z.instanceof(Request),
          requestBuilder: z.unknown(),
          envVariables: z.record(z.string(), z.string()),
        }),
      ],
      // Why no output? https://github.com/scalar/scalar/pull/7047
      // output: z.union([z.void(), z.promise(z.void())]),
    })
    .optional() as z.ZodType<
    | ((a: { request: Request; requestBuilder: any; envVariables: Record<string, string> }) => Promise<void> | void)
    | undefined
  >,
  /** Fired right before the outbound request is sent; callback receives the exact fetch Request that goes over the wire. Experimental API. */
  onRequestBuilt: z
    .function({
      input: [
        z.object({
          request: z.instanceof(Request),
          requestBuilder: z.unknown(),
          envVariables: z.record(z.string(), z.string()),
        }),
      ],
      // Why no output? https://github.com/scalar/scalar/pull/7047
      // output: z.union([z.void(), z.promise(z.void())]),
    })
    .optional() as z.ZodType<
    | ((a: { request: Request; requestBuilder: any; envVariables: Record<string, string> }) => Promise<void> | void)
    | undefined
  >,
  /** Fired before response processing. Return a Response to replace it, or nothing to keep it. */
  onResponseReceived: z.function().optional() as z.ZodType<
    ((input: { response: Response; request: Request }) => Response | void | Promise<Response | void>) | undefined
  >,
  /**
   * onShowMore is fired when the user clicks the "Show more" button on the references
   * @param tagId - The ID of the tag that was clicked
   */
  onShowMore: z
    .function({
      input: [z.string()],
      // Why no output? https://github.com/scalar/scalar/pull/7047
      // output: z.union([z.void(), z.promise(z.void())]),
    })
    .optional() as z.ZodType<((a: string) => Promise<void> | void) | undefined>,
  /**
   * onSidebarClick is fired when the user clicks on a sidebar item
   * @param href - The href of the sidebar item that was clicked
   */
  onSidebarClick: z
    .function({
      input: [z.string()],
      // Why no output? https://github.com/scalar/scalar/pull/7047
      // output: z.union([z.void(), z.promise(z.void())]),
    })
    .optional() as z.ZodType<((a: string) => Promise<void> | void) | undefined>,
  /** Keep navigation internal when embedding Scalar in a page with its own routing. */
  urlRouting: z.boolean().optional(),
  /**
   * Route using paths instead of hashes, your server MUST support this
   * @example '/standalone-api-reference/:custom(.*)?'
   * @experimental
   * @default undefined
   */
  pathRouting: z
    .object({
      basePath: z.string(),
    })
    .optional(),
  /**
   * MCP (Model Context Protocol) configuration
   * Optional. When provided, enables MCP integration with the given name and url.
   */
  mcp: z
    .object({
      /** Display name for the MCP server */
      name: z.string().optional(),
      /** URL of the MCP server */
      url: z.string().optional(),
      /** When true, disables the MCP integration */
      disabled: z.boolean().optional(),
    })
    .optional(),
  /**
   * Customize the heading portion of the hash
   * @param heading - The heading object
   * @returns A string ID used to generate the URL hash
   * @default (heading) => `#description/${heading.slug}`
   */
  generateHeadingSlug: z
    .function({
      input: [z.object({ slug: z.string().default('headingSlug') })],
      output: z.string(),
    })
    .optional(),
  /**
   * Customize the model portion of the hash
   * @param model - The model object with a name property
   * @returns A string ID used to generate the URL hash
   * @default (model) => slug(model.name)
   */
  generateModelSlug: z
    .function({
      input: [z.object({ name: z.string().default('modelName') })],
      output: z.string(),
    })
    .optional(),
  /**
   * Customize the tag portion of the hash
   * @param tag - The tag object
   * @returns A string ID used to generate the URL hash
   * @default (tag) => slug(tag.name)
   */
  generateTagSlug: z
    .function({
      input: [z.object({ name: z.string().default('tagName') })],
      output: z.string(),
    })
    .optional(),
  /**
   * Customize the operation portion of the hash
   * @param operation - The operation object
   * @returns A string ID used to generate the URL hash
   * @default (operation) => `${operation.method}${operation.path}`
   */
  generateOperationSlug: z
    .function({
      input: [
        z.object({
          path: z.string(),
          operationId: z.string().optional(),
          method: z.string(),
          summary: z.string().optional(),
        }),
      ],
      output: z.string(),
    })
    .optional(),
  /**
   * Customize the webhook portion of the hash
   * @param webhook - The webhook object
   * @returns A string ID used to generate the URL hash
   * @default (webhook) => slug(webhook.name)
   */
  generateWebhookSlug: z
    .function({
      input: [
        z.object({
          name: z.string(),
          method: z.string().optional(),
        }),
      ],
      output: z.string(),
    })
    .optional(),
  /**
   * Customize the browser tab title.
   *
   * Called whenever the section in view changes — on sidebar clicks, on scroll, and when switching documents.
   *
   * @param input - The section currently in view and the active OpenAPI document
   * @returns The string to use as the browser tab title
   * @default undefined
   */
  setPageTitle: z
    .function({
      input: [
        z.object({
          title: z.string(),
          document: z.object({
            title: z.string(),
            slug: z.string(),
          }),
        }),
      ],
      output: z.string(),
    })
    .optional(),
  /**
   * To handle redirects, pass a function that will receive:
   * - The current path with hash if pathRouting is enabled
   * - The current hash if hashRouting (default)
   * And then passes that to history.replaceState
   *
   * @example hashRouting (default)
   * ```ts
   * redirect: (hash: string) => hash.replace('#v1/old-path', '#v2/new-path')
   * ```
   * @example pathRouting
   * ```ts
   * redirect: (pathWithHash: string) => {
   *   if (pathWithHash.includes('#')) {
   *     return pathWithHash.replace('/v1/tags/user#operation/get-user', '/v1/tags/user/operation/get-user')
   *   }
   *   return null
   * }
   * ```
   */
  redirect: z
    .function({
      input: [z.string()],
      output: z.string().nullable().optional(),
    })
    .optional(),
  /**
   * Scalar uses the system font stack and no longer loads web fonts, so this option has no effect.
   * @deprecated There are no default fonts to load any more.
   * @default true
   */
  withDefaultFonts: z.boolean().optional().default(true).catch(true),
  /**
   * Whether to expand the first tag in the sidebar when no specific URL target is present
   * @default true
   */
  defaultOpenFirstTag: z.boolean().optional().default(true).catch(true),
  /**
   * Whether to expand all tags by default
   *
   * Warning: this can cause performance issues on big documents
   * @default false
   */
  defaultOpenAllTags: z.boolean().optional().default(false).catch(false),
  /**
   * Whether to expand all models by default
   *
   * Warning: this can cause performance issues on big documents
   * @default false
   */
  expandAllModelSections: z.boolean().optional().default(false).catch(false),
  /**
   * Whether to show parameter details by default. Set to false to collapse each parameter.
   * @default true
   */
  expandAllParameters: z.boolean().optional().default(true).catch(true),
  /**
   * Whether to expand all responses by default
   *
   * Warning: this can cause performance issues on big documents
   * @default false
   */
  expandAllResponses: z.boolean().optional().default(false).catch(false),
  /**
   * Whether to expand all nested schema properties by default. Each row keeps
   * its own disclosure control, so nested sections can still be collapsed
   * manually.
   *
   * Warning: this can cause performance issues on big documents
   * @default false
   */
  expandAllSchemaProperties: z.boolean().optional().default(false).catch(false),
  /**
   * Maximum initially visible top-level request body properties.
   * Set to 0 to show all without expanding nested properties.
   * @default 12
   */
  maxVisibleRequestBodyProperties: z.number().int().nonnegative().optional().default(12).catch(12),
  /**
   * Function to sort tags
   * @default 'alpha' for alphabetical sorting
   */
  tagsSorter: z
    .union([
      z.literal('alpha'),
      z.function({
        input: [z.any(), z.any()],
        output: z.number(),
      }),
    ])
    .optional(),
  /**
   * Function to sort operations
   * @default 'alpha' for alphabetical sorting
   */
  operationsSorter: z
    .union([
      z.literal('alpha'),
      z.literal('method'),
      z.function({
        input: [z.any(), z.any()],
        output: z.number(),
      }),
    ])
    .optional(),
  /**
   * Order the schema properties by
   * @default 'alpha' for alphabetical sorting
   */
  orderSchemaPropertiesBy: z
    .union([z.literal('alpha'), z.literal('preserve')])
    .optional()
    .default('alpha')
    .catch('alpha'),
  /**
   * Arrow-key navigation over the schema disclosure toggles.
   * @default false
   */
  schemaKeyboardNav: z.boolean().optional().default(false).catch(false),
  /**
   * Sort the schema properties by required ones first
   * @default true
   */
  orderRequiredPropertiesFirst: z.boolean().optional().default(true).catch(true),
})

/**
 * Pure configuration without the sources
 *
 * @deprecated Remove this once the types have been fully migrated
 */
export type ApiReferenceConfigurationRaw = Omit<
  z.infer<typeof apiReferenceConfigurationSchema>, // Remove deprecated attributes
  'proxy' | 'spec' | 'authentication' | 'showToolbar'
> & {
  authentication?: AuthenticationConfiguration
}

/**
 * Configuration for the Scalar Api Reference integrations
 *
 * See the type `ApiReferenceConfigurationWithSource` or `AnyApiReferenceConfiguration`\
 * for the configuration that includes the sources for you OpenAPI documents
 */
export type ApiReferenceConfiguration = ApiReferenceConfigurationRaw & {
  /** @deprecated
   * This type now refers to the base configuration that does not include the sources.
   * Use the type `ApiReferenceConfigurationWithSource` instead.
   */
  url?: SourceConfiguration['url']
  /** @deprecated
   * This type now refers to the base configuration that does not include the sources.
   * Use the type `ApiReferenceConfigurationWithSource` instead.
   */
  content?: SourceConfiguration['content']
  /**
   * Fired before the outbound request is built and sent. Mutate the **request builder** so the eventual fetch call
   * reflects your changes (method, path, headers, body, and related fields).
   *
   * The `request` passed here is **not** the object sent over the wire; the actual request is rebuilt from the builder
   * afterwards. Use `onRequestBuilt` instead when you need the exact outgoing request (for example, to hash a
   * `multipart/form-data` body for request signing).
   *
   * **Experimental:** The builder matches {@link https://github.com/scalar/scalar/blob/main/packages/workspace-store/src/request-example/builder/request-factory.ts RequestFactory}
   * (`import type { RequestFactory } from '@scalar/workspace-store/request-example'`). That shape is still experimental and may change in minor releases.
   *
   * @param input - Hook argument from the integration layer.
   * @param input.request - **Deprecated** when treated as a fetch API `Request`. Prefer thinking of this value as the
   * mutable builder ({@link https://github.com/scalar/scalar/blob/main/packages/workspace-store/src/request-example/builder/request-factory.ts RequestFactory}).
   * Some call sites only pass this property.
   * @param input.requestBuilder - The same builder when exposed under this name; **prefer** mutating this when your integration provides it.
   * @returns void or a promise that resolves when the hook finishes
   * @example
   * ```ts
   * onBeforeRequest: ({ request: builder }) => {
   *   builder.headers.set('Authorization', 'Bearer <token>')
   * }
   * ```
   */
  onBeforeRequest?: (input: {
    request: Request
    requestBuilder: any
    envVariables: Record<string, string>
  }) => void | Promise<void> | undefined
  /**
   * Fired before response processing. Return a Response to replace the body, status, or headers
   * used by the client, or return nothing to keep the current response. Receives a clone so
   * reading the body does not consume the client response. Avoid reading unbounded streams.
   */
  onResponseReceived?: (input: { response: Response; request: Request }) => Response | void | Promise<Response | void>
  /**
   * Fired after the outbound fetch `Request` has been built, right before it is sent. The `request` is the exact
   * object handed to fetch: mutating its headers modifies the outgoing request, and hashing its body produces a
   * hash that matches what the server receives (useful for request signing — a rebuilt `multipart/form-data` body
   * would get a different boundary).
   *
   * Use `onBeforeRequest` instead when you need to mutate the request builder (method, path, query, body,
   * security); those mutations have no effect at this stage because the request is already built.
   *
   * **Experimental:** This API may change in minor releases.
   *
   * @param input - Hook argument from the integration layer.
   * @param input.request - The exact fetch API `Request` that will be sent. Mutate its headers to modify the outgoing request.
   * @param input.requestBuilder - The builder the request was built from, for inspection. Mutating it has no effect at this stage.
   * @param input.envVariables - Resolved environment variables for the active environment.
   * @returns void or a promise that resolves when the hook finishes
   * @example
   * ```ts
   * onRequestBuilt: async ({ request }) => {
   *   const bodyHash = await hash(await request.clone().arrayBuffer())
   *   request.headers.set('X-Body-Hash', bodyHash)
   * }
   * ```
   */
  onRequestBuilt?: (input: {
    request: Request
    requestBuilder: any
    envVariables: Record<string, string>
  }) => void | Promise<void> | undefined
}

/** Migrate the configuration through a transform */
// const migrateConfiguration = <T extends z.infer<typeof _apiReferenceConfigurationSchema>>

/** Configuration for the Api Reference */
export const apiReferenceConfigurationWithSourceSchema: z.ZodType<
  Omit<ApiReferenceConfiguration, 'url' | 'content'> & SourceConfiguration
> = apiReferenceConfigurationSchema.extend(sourceConfigurationSchema.shape).transform((parsed) => {
  // Migration removes the deprecated field from this same configuration object.
  const configuration: Omit<typeof parsed, 'showToolbar'> & Partial<Pick<typeof parsed, 'showToolbar'>> = parsed
  // Migrate hideDownloadButton to documentDownloadType
  if (configuration.hideDownloadButton) {
    console.warn(
      `[DEPRECATED] You're using the deprecated 'hideDownloadButton' attribute. Use 'documentDownloadType: 'none'' instead.`,
    )

    configuration.documentDownloadType = 'none'
  }

  // Remove the spec prefix
  if (configuration.spec?.url) {
    console.warn(
      `[DEPRECATED] You're using the deprecated 'spec.url' attribute. Remove the spec prefix and move the 'url' attribute to the top level.`,
    )

    configuration.url = configuration.spec.url
    delete configuration.spec
  }

  if (configuration.spec?.content) {
    console.warn(
      `[DEPRECATED] You're using the deprecated 'spec.content' attribute. Remove the spec prefix and move the 'content' attribute to the top level.`,
    )

    configuration.content = configuration.spec.content
    delete configuration.spec
  }

  // Migrate proxy URL
  if (configuration.proxy) {
    console.warn(
      `[DEPRECATED] You're using the deprecated 'proxy' attribute, rename it to 'proxyUrl' or update the package.`,
    )

    if (!configuration.proxyUrl) {
      configuration.proxyUrl = configuration.proxy
    }

    delete configuration.proxy
  }

  // Migrate fetch to customFetch
  if (configuration.fetch) {
    console.warn(`[DEPRECATED] You're using the deprecated 'fetch' attribute. Use 'customFetch' instead.`)

    if (!configuration.customFetch) {
      configuration.customFetch = configuration.fetch
    }

    delete configuration.fetch
  }

  if (configuration.proxyUrl === OLD_PROXY_URL) {
    console.warn(`[DEPRECATED] Warning: configuration.proxyUrl points to our old proxy (${OLD_PROXY_URL}).`)
    console.warn(`[DEPRECATED] We are overwriting the value and use the new proxy URL (${NEW_PROXY_URL}) instead.`)
    console.warn(
      `[DEPRECATED] Action Required: You should manually update your configuration to use the new URL (${NEW_PROXY_URL}). Read more: https://github.com/scalar/scalar`,
    )

    configuration.proxyUrl = NEW_PROXY_URL
  }

  // Migrate showToolbar to showDeveloperTools
  if (configuration.showToolbar && configuration.showToolbar !== 'localhost') {
    console.warn(`[DEPRECATED] You're using the deprecated 'showToolbar' attribute. Use 'showDeveloperTools' instead.`)

    configuration.showDeveloperTools = configuration.showToolbar

    delete configuration.showToolbar
  }

  return configuration
})

/**
 * User facing configuration that includes the document source configuration
 */
export type ApiReferenceConfigurationWithSource = Omit<
  z.infer<typeof apiReferenceConfigurationWithSourceSchema>,
  // Remove deprecated attributes
  'proxy' | 'spec' | 'authentication' | 'showToolbar'
> & {
  authentication?: AuthenticationConfiguration
}

/**
 * Configuration for a single config with multiple sources
 * The configuration will be shared between the documents
 */
export type ApiReferenceConfigurationWithMultipleSources = ApiReferenceConfigurationWithSource & {
  sources: SourceConfiguration[]
}

/** Configuration for multiple Api References */
export type AnyApiReferenceConfiguration =
  | Partial<ApiReferenceConfigurationWithSource>
  | Partial<ApiReferenceConfigurationWithMultipleSources>
  | Partial<ApiReferenceConfigurationWithSource>[]
  | Partial<ApiReferenceConfigurationWithMultipleSources>[]
