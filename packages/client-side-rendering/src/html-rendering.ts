import { escapeCssForStyleTag } from '@scalar/helpers/dom/escape-css-for-style-tag'
import { escapeJsonForInlineScript } from '@scalar/helpers/json/escape-json-for-inline-script'
import { serializePropertyKey } from '@scalar/helpers/json/serialize-property-key'
import type { AnyApiReferenceConfiguration, HtmlRenderingConfiguration } from '@scalar/types/api-reference'

export type { AnyApiReferenceConfiguration, HtmlRenderingConfiguration }

/**
 * Default CDN URL for the @scalar/api-reference UMD standalone bundle.
 *
 * This is the classic build that registers a global `window.Scalar` and is loaded through a plain
 * `<script src="...">` tag. It is used when the UMD bundle is selected via `cdn` or `bundle: false`.
 */
export const DEFAULT_CDN = 'https://cdn.jsdelivr.net/npm/@scalar/api-reference'

/**
 * Default CDN URL for the @scalar/api-reference ESM standalone build (added in #9871).
 *
 * This is the default: it is loaded as a `<script type="module">`, so the browser only downloads the
 * lazy chunks the rendered page needs instead of the whole monolithic UMD bundle.
 */
export const DEFAULT_ESM_CDN = 'https://cdn.jsdelivr.net/npm/@scalar/api-reference/esm.js'

/**
 * Escape HTML special characters in user-provided strings.
 */
const escapeHtml = (str: string): string => {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/**
 * Escape a value for use inside a double-quoted HTML attribute.
 *
 * On top of the regular HTML escaping we also encode double quotes so the value cannot break out of
 * the attribute. Used for the CSP nonce, which is attacker-influenced in some setups.
 */
const escapeHtmlAttribute = (str: string): string => escapeHtml(str).replace(/"/g, '&quot;')

/** Resolve the configured locale to a language tag for the standalone HTML page. */
const getDocumentLanguage = (locale: unknown): string => {
  const normalized = typeof locale === 'string' ? locale.trim().replaceAll('_', '-') : ''
  // A locale with malformed subtags or a POSIX suffix may still identify its base language.
  const [baseLanguage] = normalized.split(/[-.@]/, 1)

  for (const candidate of new Set([normalized, baseLanguage])) {
    if (!candidate) {
      continue
    }

    try {
      return new Intl.Locale(candidate).toString()
    } catch (error) {
      if (!(error instanceof RangeError)) {
        throw error
      }
    }
  }

  return 'en'
}

/**
 * Build a ` nonce="..."` attribute (with a leading space) when a nonce is provided, otherwise an
 * empty string. Returned ready to be interpolated into a tag.
 */
const nonceAttribute = (nonce?: string): string => (nonce ? ` nonce="${escapeHtmlAttribute(nonce)}"` : '')

/**
 * Helper function to add consistent indentation to multiline strings
 * @param str The string to indent
 * @param spaces Number of spaces for each level
 * @param initialIndent Whether to indent the first line
 */
const addIndent = (str: string, spaces: number = 2, initialIndent: boolean = false): string => {
  const indent = ' '.repeat(spaces)
  const lines = str.split('\n')
  return lines
    .map((line, index) => {
      if (index === 0 && !initialIndent) {
        return line
      }
      return `${indent}${line}`
    })
    .join('\n')
}

/**
 * Generate the style tag with custom theme if needed
 */
const getStyles = (configuration: Record<string, unknown>, customTheme: string, nonce?: string): string => {
  const styles: string[] = []

  if (configuration.customCss) {
    styles.push('/* Custom CSS */')
    styles.push(configuration.customCss as string)
  }

  if (!configuration.theme && customTheme) {
    styles.push('/* Custom Theme */')
    styles.push(customTheme)
  }

  if (styles.length === 0) {
    return ''
  }

  return `
    <style type="text/css"${nonceAttribute(nonce)}>
      ${addIndent(escapeCssForStyleTag(styles.join('\n\n')), 6)}
    </style>`
}

/**
 * Render the Scalar API Reference as a complete HTML document using the CDN.
 *
 * Generates static HTML that loads the @scalar/api-reference standalone bundle
 * from a CDN and renders client-side. No server-side dependencies required.
 *
 * For server-side rendering with hydration, use the server module instead.
 */
export function renderApiReference(
  options: {
    /** The API reference configuration. */
    config: AnyApiReferenceConfiguration
    /** Page title. Defaults to "Scalar API Reference". */
    pageTitle?: string
    /** CDN URL for the standalone bundle. Defaults to jsDelivr. */
    cdn?: string
    /**
     * A Content Security Policy (CSP) nonce to apply to the generated inline `<script>` and `<style>`
     * tags (and the CDN `<script>` tag).
     *
     * When set, a `<meta property="csp-nonce">` tag is also emitted so the standalone bundle can apply
     * the same nonce to the stylesheet it injects at runtime. This lets the API Reference run under a
     * strict `script-src` with no `unsafe-inline` and no `unsafe-eval`.
     *
     * Note: `style-src` still needs `'unsafe-inline'`, because the reference renders inline
     * `style="..."` attributes that a CSP nonce cannot authorize.
     */
    nonce?: string
    /**
     * Which build to load. The modern, code-split ESM build is the default.
     *
     * Pass a URL string to load a specific ESM build, or `false` to fall back to the classic UMD
     * bundle. When set, `bundle` takes precedence over both `cdn` and the `nonce` fallback.
     *
     * When a `nonce` is set (a strict, nonce-based CSP) the UMD bundle is used by default, because the
     * ESM build's `import`-loaded chunks cannot be nonced. Pass `bundle: true` to force the ESM build
     * if your CSP uses `'strict-dynamic'`.
     */
    bundle?: string | boolean
  },
  customTheme = '',
): string {
  const { config: givenConfig, pageTitle, cdn, nonce } = options
  const title = escapeHtml(pageTitle ?? 'Scalar API Reference')

  const unwrapped = Array.isArray(givenConfig) ? givenConfig[0] : givenConfig
  const lang = escapeHtmlAttribute(getDocumentLanguage(unwrapped?.localization?.locale))
  // `bundle` may also arrive inside the config object (integrations spread unknown options into it),
  // so read it from there too and keep it out of the config that gets serialized to the client.
  const { customCss, theme, bundle: configBundle, ...rest } = (unwrapped ?? {}) as Record<string, unknown>
  const bundle = (options.bundle ?? configBundle) as string | boolean | undefined

  const configuration = getConfiguration({
    ...rest,
    ...(theme ? { theme } : {}),
    ...(customCss !== undefined ? { customCss } : {}),
  } as Record<string, unknown>)

  // Expose the nonce to the standalone bundle so it can apply it to the stylesheet it injects at
  // runtime (the bundle reads `meta[property=csp-nonce]` when built with `useStrictCSP`).
  const cspNonceMeta = nonce ? `\n    <meta property="csp-nonce" content="${escapeHtmlAttribute(nonce)}" />` : ''

  return `<!doctype html>
<html lang="${lang}">
  <head>
    <title>${title}</title>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1" />${cspNonceMeta}${getStyles(configuration as Record<string, unknown>, customTheme, nonce)}
  </head>
  <body>
    <div id="app"></div>${getScriptTags(configuration, cdn, nonce, bundle)}
  </body>
</html>`
}

/**
 * Helper function to serialize arrays that may contain functions
 */
const serializeArrayWithFunctions = (arr: unknown[]): string => {
  return `[${arr.map((item) => (typeof item === 'function' ? item.toString() : escapeJsonForInlineScript(JSON.stringify(item) ?? 'undefined'))).join(', ')}]`
}

/**
 * Serialize a configuration object to a JavaScript object literal string.
 *
 * Unlike `JSON.stringify`, this preserves function-valued properties (for example `onBeforeRequest`
 * or the request hooks) by emitting them as literal JavaScript source via `Function.prototype.toString()`.
 * That is what lets callbacks survive being written into an inline `<script>` tag, or across any other
 * boundary that would otherwise JSON-serialize the configuration and silently drop functions.
 *
 * Function values are trusted executable code, not untrusted configuration data. Their source
 * must be safe to embed in an inline script.
 *
 * Note: functions must be arrow functions or `function` expressions. Object method shorthand
 * (`onBeforeRequest(request) {}`) does not serialize to a valid standalone expression.
 */
export function serializeConfigToJs(configuration: Record<string, unknown>): string {
  const restConfig = { ...configuration }

  const functionProps: string[] = []

  for (const [key, value] of Object.entries(configuration)) {
    if (typeof value === 'function') {
      functionProps.push(`${serializePropertyKey(key)}: ${value.toString()}`)
      delete restConfig[key]
    } else if (Array.isArray(value) && value.some((item) => typeof item === 'function')) {
      functionProps.push(`${serializePropertyKey(key)}: ${serializeArrayWithFunctions(value)}`)
      delete restConfig[key]
    }
  }

  const jsonString = escapeJsonForInlineScript(JSON.stringify(restConfig, null, 2))
  const indentedJsonString = jsonString
    .split('\n')
    .map((line, index) => (index === 0 ? line : `      ${line}`))
    .join('\n')

  if (functionProps.length === 0) {
    return indentedJsonString
  }

  if (jsonString === '{}') {
    return `{\n        ${functionProps.join(',\n        ')}\n      }`
  }

  const jsonWithoutClosingBrace = indentedJsonString.split('\n').slice(0, -1).join('\n')
  return `${jsonWithoutClosingBrace},\n        ${functionProps.join(',\n        ')}\n      }`
}

/**
 * The script tag(s) to load the @scalar/api-reference package from the CDN and initialize it.
 *
 * By default this loads the modern, code-split ESM build as a `<script type="module">` that imports
 * `createApiReference` directly (from `DEFAULT_ESM_CDN`), so the browser only downloads the lazy
 * chunks the page needs rather than the whole monolithic UMD bundle before it can paint.
 *
 * The classic UMD bundle — loaded via `<script src>` and `Scalar.createApiReference`, exactly as
 * before — is used instead when it is the safer choice or is explicitly requested: when a `nonce` is
 * set (see below), when a `cdn` URL is given (for example to pin a version), or when `bundle: false`.
 * Set `bundle` to `true` or a URL string to force the ESM build in those cases; `bundle` takes
 * precedence over both `cdn` and the `nonce` fallback.
 *
 * A `nonce` signals a strict, nonce-based `script-src` CSP. The ESM build pulls its chunks with native
 * `import`, which cannot carry a nonce, so those requests are blocked under such a policy unless it
 * also has `'strict-dynamic'` (or allow-lists the CDN host). The single-file UMD bundle has no such
 * follow-up requests, so it is the safe default when a `nonce` is present.
 */
export function getScriptTags(
  configuration: Record<string, unknown>,
  cdn?: string,
  nonce?: string,
  bundle?: string | boolean,
): string {
  const configString = serializeConfigToJs(configuration)

  const nonceAttr = nonceAttribute(nonce)

  // The ESM build is the default, but fall back to the single-file UMD bundle when it is the safe or
  // requested choice: a `nonce` (strict nonce-based CSP, where the ESM build's `import`-loaded chunks
  // cannot be nonced), a `cdn` URL, or `bundle: false`. An explicit `bundle` (true/URL) always wins.
  const useUmd = bundle === false || (bundle === undefined && (cdn !== undefined || Boolean(nonce)))

  if (!useUmd) {
    const esmUrl = typeof bundle === 'string' ? bundle : DEFAULT_ESM_CDN

    return `
    <!-- Load the Scalar API Reference -->
    <script type="module"${nonceAttr}>
      import { createApiReference } from '${esmUrl}'

      createApiReference('#app', ${configString})
    </script>`
  }

  return `
    <!-- Load the Script -->
    <script src="${cdn ?? DEFAULT_CDN}"${nonceAttr}></script>

    <!-- Initialize the Scalar API Reference -->
    <script type="text/javascript"${nonceAttr}>
      Scalar.createApiReference('#app', ${configString})
    </script>`
}

/**
 * The configuration to pass to the @scalar/api-reference package.
 */
export const getConfiguration = (
  givenConfiguration: Partial<HtmlRenderingConfiguration> | Record<string, unknown>,
): Record<string, unknown> => {
  const configuration = { ...givenConfiguration } as Record<string, unknown>

  // Execute content if it's a function
  if (typeof configuration.content === 'function') {
    configuration.content = (configuration.content as () => unknown)()
  }

  // Only remove content if url is provided
  if (configuration.content && configuration.url) {
    delete configuration.content
  }

  return configuration
}
