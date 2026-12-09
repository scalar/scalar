import type { PluginConfiguration } from '@scalar/snippetz'
import type { AvailableClient, ClientId, TargetId } from '@scalar/types/snippetz'
import { encode } from 'js-base64'

import { getSnippet } from '@/helpers/get-snippet'
import type { SecuritySchemeObjectSecret } from '@/request-example/builder'
import { type OperationToHarProps, operationToHar } from '@/request-example/har/operation-to-har'
import { CookieSerializationError } from '@/request-example/har/process-parameters'

/** Everything operationToHar needs, plus the built-in client that prints the request. */
export type GenerateCodeSampleProps = Omit<OperationToHarProps, 'securitySchemes'> & {
  /** A built-in client, such as `shell/curl`. */
  clientId: AvailableClient
  /** Security schemes to apply, with any secrets the reader entered. */
  securitySchemes: SecuritySchemeObjectSecret[]
}

/**
 * The printed request. `displayContent` is set when it differs from `content`, which happens when
 * Basic credentials are masked for display. `ok` is false when the sample could not be generated
 * and `content` holds the message the API reference shows instead.
 */
export type GeneratedCodeSample = {
  ok: boolean
  content: string
  displayContent?: string
  /** Why generation failed. Callers decide whether to log it; Markdown output drops the sample quietly. */
  error?: unknown
}

type BasicAuth = NonNullable<PluginConfiguration['auth']>

const isBasicAuthScheme = (
  scheme: SecuritySchemeObjectSecret,
): scheme is Extract<SecuritySchemeObjectSecret, { type: 'http' }> & { scheme: 'basic' } =>
  scheme.type === 'http' && scheme.scheme === 'basic'

const credentialMask = '••••••••'
const basicAuthPlaceholders = { username: 'username', password: 'password' }
const placeholderPair = `${basicAuthPlaceholders.username}:${basicAuthPlaceholders.password}`

/** Find synthetic credentials whose literal and encoded forms cannot match authored snippet content. */
const createPreviewAuth = (content: string, auth: BasicAuth): { auth: BasicAuth; token: string } => {
  // Keep Unicode usernames on the same serialization path as the original.
  const usernamePrefix = /\P{ASCII}/u.test(auth.username) ? 'é' : ''
  let marker = '_SCALAR_BASIC_'
  let suffix = 1
  while (true) {
    const username = auth.username ? `${usernamePrefix}${marker}USER_` : ''
    const password = auth.password ? `${marker}PASSWORD_` : ''
    const token = encode(`${username}:${password}`)
    if (!content.includes(marker) && !content.includes(token)) {
      return { auth: { username, password }, token }
    }
    marker = `_SCALAR_BASIC_${suffix++}_`
  }
}

/**
 * Print an operation's request with a built-in client, the way the API reference's code example
 * does. Never throws: a failure comes back with `ok: false` and the message the reference shows.
 *
 * @param includePreview - Also produce the masked text the reference displays for Basic credentials
 */
export const generateCodeSample = (
  { clientId, securitySchemes, ...props }: GenerateCodeSampleProps,
  includePreview = false,
): GeneratedCodeSample => {
  try {
    const basicScheme = securitySchemes.find(isBasicAuthScheme)
    const username = basicScheme?.['x-scalar-secret-username'] ?? ''
    const password = basicScheme?.['x-scalar-secret-password'] ?? ''
    const hasCredentials = Boolean(username || password)
    const auth = hasCredentials ? { username, password } : basicAuthPlaceholders
    const configuration = basicScheme ? { auth } : undefined

    const harRequest = operationToHar({
      ...props,
      // snippetz prints Basic auth from its configuration, in each client's own idiom.
      securitySchemes: basicScheme ? securitySchemes.filter((scheme) => !isBasicAuthScheme(scheme)) : securitySchemes,
    })

    const [targetKey, clientKey] = clientId.split('/') as [TargetId, ClientId<TargetId>]
    const hasAuthorizationHeader = harRequest.headers.some(({ name }) => name.toLowerCase() === 'authorization')
    const [error, content] = getSnippet(targetKey, clientKey, harRequest, configuration)
    if (error) {
      return { ok: false, content: error.message, error }
    }

    if (
      !includePreview ||
      !basicScheme ||
      hasAuthorizationHeader ||
      (!hasCredentials && !content.includes(encode(placeholderPair)))
    ) {
      return { ok: true, content }
    }

    // Generate the preview with synthetic credentials so language-specific escaping cannot reveal real values.
    const { auth: previewAuth, token } = createPreviewAuth(content, auth)
    const [, preview] = getSnippet(targetKey, clientKey, harRequest, { auth: previewAuth })
    let displayContent = preview?.replaceAll(token, hasCredentials ? credentialMask : placeholderPair) ?? ''
    if (previewAuth.username) {
      const usernameDisplay = hasCredentials ? credentialMask : basicAuthPlaceholders.username
      displayContent = displayContent
        .replaceAll(encodeURIComponent(previewAuth.username), usernameDisplay)
        .replaceAll(previewAuth.username, usernameDisplay)
    }
    if (previewAuth.password) {
      displayContent = displayContent.replaceAll(
        previewAuth.password,
        hasCredentials ? credentialMask : basicAuthPlaceholders.password,
      )
    }
    return displayContent === content ? { ok: true, content } : { ok: true, content, displayContent }
  } catch (error) {
    return {
      ok: false,
      content: error instanceof CookieSerializationError ? error.message : 'Error generating code snippet',
      error,
    }
  }
}
