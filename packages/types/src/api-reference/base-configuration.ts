import { z } from '../zod'
import { apiClientPluginSchema } from './api-client-plugin'

const externalUrlsSchema = z.object({
  dashboardUrl: z.string().prefault('https://dashboard.scalar.com'),
  registryUrl: z.string().prefault('https://registry.scalar.com'),
  proxyUrl: z.string().prefault('https://proxy.scalar.com'),
  apiBaseUrl: z.string().prefault('https://api.scalar.com'),
})

/** External service URLs used by Scalar packages */
export type ExternalUrls = z.output<typeof externalUrlsSchema>

export const OLD_PROXY_URL = 'https://api.scalar.com/request-proxy'
export const NEW_PROXY_URL = 'https://proxy.scalar.com'

/** The built-in themes */
const themeIdSchema = z.enum([
  'alternate',
  'default',
  'moon',
  'purple',
  'solarized',
  'bluePlanet',
  'deepSpace',
  'saturn',
  'kepler',
  'elysiajs',
  'fastify',
  'mars',
  'laserwave',
  'halloween',
  'none',
])

/** Lowercase words separated by hyphens, for example `my-brand` */
const customThemeSlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)

/** A theme loaded from a stylesheet URL */
const customThemeSchema = z.object({
  /** Name to select the theme with, for example `theme: 'my-brand'`. Built-in theme names always win. */
  slug: customThemeSlugSchema,
  /** Display name, for example in the developer tools */
  name: z.string(),
  /** URL of the stylesheet, absolute or relative to the page */
  url: z.string(),
  /**
   * Built-in theme the stylesheet builds on
   *
   * @default 'default'
   */
  extends: themeIdSchema.exclude(['none']).optional(),
  /** Description of the theme */
  description: z.string().optional(),
})

/** Shared configuration for the API Reference and API Client */
export const baseConfigurationSchema = z.object({
  /**
   * The title of the OpenAPI document.
   *
   * @example 'Scalar Galaxy'
   */
  title: z.string().optional(),
  /**
   * The slug of the OpenAPI document used in the URL.
   *
   * If none is passed, the title will be used.
   *
   * If no title is used, it'll just use the index.
   *
   * @example 'scalar-galaxy'
   */
  slug: z.string().optional(),
  /** Prefill authentication */
  authentication: z.any().optional(), // Temp until we bring in the new auth
  /** Base URL for the API server */
  baseServerURL: z.string().optional(),
  /**
   * Whether to hide the client button
   * @default false
   */
  hideClientButton: z.boolean().optional().default(false).catch(false),
  /** URL to a request proxy for the API client */
  proxyUrl: z.string().optional(),
  /** HTTP(S) origins treated as local for API proxy routing and OAuth authorization. */
  trustedLocalOrigins: z.array(z.string()).optional().catch(undefined),
  /**
   * Default OAuth 2.0 redirect URI used to prefill auth flows in the API client.
   *
   * This is especially useful in desktop wrappers (for example Electron),
   * where `window.location` can be a `file://` URL that OAuth providers reject.
   */
  oauth2RedirectUri: z.string().optional(),
  /** Key used with CTRL/CMD to open the search modal (defaults to 'k' e.g. CMD+k) */
  searchHotKey: z
    .enum([
      'a',
      'b',
      'c',
      'd',
      'e',
      'f',
      'g',
      'h',
      'i',
      'j',
      'k',
      'l',
      'm',
      'n',
      'o',
      'p',
      'q',
      'r',
      's',
      't',
      'u',
      'v',
      'w',
      'x',
      'y',
      'z',
    ])
    .optional(),
  /** List of OpenAPI server objects */
  servers: z.array(z.any()).optional(), // Using any for OpenAPIV3_1.ServerObject
  /**
   * Whether to show the sidebar
   * @default true
   */
  showSidebar: z.boolean().optional().default(true).catch(true),
  /**
   * Whether and when to show the developer tools.
   *
   * @default 'localhost' to only show the toolbar on localhost or similar hosts
   */
  showDeveloperTools: z.enum(['always', 'localhost', 'never']).optional().default('localhost').catch('localhost'),
  /**
   * Sets the visibility of the developer tools
   * @default 'localhost' to only show the toolbar on localhost or similar hosts
   * @deprecated Use showDeveloperTools instead
   */
  showToolbar: z.enum(['always', 'localhost', 'never']).optional().default('localhost').catch('localhost'),
  /**
   * Whether to use the operation summary or the operation path for the sidebar and search
   * @default 'summary'
   */
  operationTitleSource: z.enum(['summary', 'path']).optional().default('summary').catch('summary'),
  /** A built-in theme, or the slug of one of the `customThemes` */
  theme: z.union([themeIdSchema, customThemeSlugSchema]).optional().default('default').catch('default'),
  /**
   * Themes loaded from a stylesheet URL, selected with `theme` by their slug.
   *
   * The stylesheet is imported into the same cascade layer as the built-in themes, on top of the
   * theme it extends, so it only needs the variables it changes and `customCss` still overrides it.
   *
   * @example [{ slug: 'my-brand', name: 'My Brand', url: '/themes/my-brand.css' }]
   */
  customThemes: z.array(customThemeSchema).optional().catch(undefined),
  /** Integration type identifier */
  _integration: z
    .enum([
      'adonisjs',
      'astro',
      'docusaurus',
      'dotnet',
      'elysiajs',
      'express',
      'fastapi',
      'fastify',
      'go',
      'hono',
      'html',
      'laravel',
      'litestar',
      'nestjs',
      'nextjs',
      'nitro',
      'nuxt',
      'platformatic',
      'react',
      'rust',
      'svelte',
      'vue',
    ])
    .nullable()
    .optional(),
  /** onRequestSent is fired when a request is sent */
  onRequestSent: z
    .function({
      input: [z.string()],
      output: z.void(),
    })
    .optional(),
  /** Whether to persist auth to local storage */
  persistAuth: z.boolean().optional().default(false).catch(false),
  /** Plugins for the API client */
  plugins: z.array(apiClientPluginSchema).optional(),
  /** Enables / disables telemetry */
  telemetry: z.boolean().optional().default(true),
  /** A bunch of external URLs to Scalar's services. */
  externalUrls: externalUrlsSchema.prefault({}),
})

/** Shared configuration for the API Reference and API Client */
export type BaseConfiguration = z.infer<typeof baseConfigurationSchema>
