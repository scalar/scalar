import type { AvailableClient, ClientId, PluginConfiguration, TargetId } from '@scalar/snippetz'
import type { MultipartNaming } from '@scalar/types/api-reference'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { SecuritySchemeObjectSecret } from '@scalar/workspace-store/request-example'
import type { XScalarCookie } from '@scalar/workspace-store/schemas/extensions/general/x-scalar-cookies'
import type { XCodeSample } from '@scalar/workspace-store/schemas/extensions/operation'
import type { OperationObject, ServerObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { encode } from 'js-base64'

import { type CustomCodeSampleId, getCustomClientIds } from './generate-client-options'
import { getSnippet } from './get-snippet'
import { operationToHar } from './operation-to-har/operation-to-har'
import { CookieSerializationError } from './operation-to-har/process-parameters'

type GenerateCodeSnippetProps = {
  /** The selected client/language for code generation (e.g., 'node/fetch') or a custom code sample ID. */
  clientId: AvailableClient | CustomCodeSampleId | undefined
  /** The Content-Type header value for the request body (e.g., 'application/json'). */
  contentType: string | undefined
  /** Array of custom code samples defined in the OpenAPI x-codeSamples extension. */
  customCodeSamples: XCodeSample[]
  /** The specific example value to use when generating the code snippet. */
  example: string | undefined
  /** The HTTP method for the operation (e.g., GET, POST, PUT). */
  method: string
  /** The OpenAPI operation object containing request/response details. */
  operation: OperationObject
  /** The API endpoint path (e.g., '/users/{id}'). */
  path: string
  /** Array of security schemes to apply to the request (e.g., API keys, OAuth). */
  securitySchemes: SecuritySchemeObjectSecret[]
  /** The server object defining the base URL for the API request. */
  server: ServerObject | null
  /** Workspace + document cookies */
  globalCookies?: XScalarCookie[]
  /** Whether to include default headers (e.g., Accept, Content-Type) automatically. */
  includeDefaultHeaders?: boolean
  /** Selected oneOf/anyOf variants for nested request body example generation. */
  /** Originating OpenAPI version, used for XML mapping rules. */
  openapiVersion?: string
  jsonSchemaDialect?: string
  multipartNaming?: MultipartNaming
  requestBodyCompositionSelection?: Record<string, number>
  /** Whether to disable parameters by default. */
  defaultDisabledParameters?: boolean
}

type GeneratedSnippet = { content: string | null; displayContent?: string }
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

const generateSnippet = (
  {
    clientId,
    customCodeSamples,
    includeDefaultHeaders = false,
    operation,
    method,
    path,
    example,
    contentType,
    server,
    securitySchemes,
    globalCookies,
    openapiVersion,
    jsonSchemaDialect,
    multipartNaming,
    requestBodyCompositionSelection,
    defaultDisabledParameters,
  }: GenerateCodeSnippetProps,
  includePreview: boolean,
): GeneratedSnippet => {
  try {
    if (!clientId) {
      return { content: '' }
    }

    // Use the selected custom example, matched by its language-keyed id
    if (clientId.startsWith('custom')) {
      const ids = getCustomClientIds(customCodeSamples)
      const samples = customCodeSamples.filter((_, index) => ids[index] === clientId)
      if (!samples.some((sample) => sample.example !== undefined)) {
        const source = samples[0]?.source
        return { content: typeof source === 'object' ? null : (source ?? 'Custom example not found') }
      }

      const content = getResolvedRef(operation.requestBody)?.content ?? {}
      const mediaType = contentType ?? Object.keys(content)[0]
      const exampleKey = example ?? Object.keys(content[mediaType ?? '']?.examples ?? {})[0]
      const sample =
        samples.find((sample) => sample.example === exampleKey && sample.contentType === mediaType) ??
        samples.find((sample) => sample.example === exampleKey && sample.contentType === undefined)
      return { content: typeof sample?.source === 'string' ? sample.source : null }
    }

    const basicScheme = securitySchemes.find(isBasicAuthScheme)
    const username = basicScheme?.['x-scalar-secret-username'] ?? ''
    const password = basicScheme?.['x-scalar-secret-password'] ?? ''
    const hasCredentials = Boolean(username || password)
    const auth = hasCredentials ? { username, password } : basicAuthPlaceholders
    const configuration = basicScheme && auth.username ? { auth } : undefined

    const harRequest = operationToHar({
      operation,
      contentType,
      method,
      path,
      server,
      securitySchemes: basicScheme ? securitySchemes.filter((scheme) => !isBasicAuthScheme(scheme)) : securitySchemes,
      example,
      globalCookies,
      includeDefaultHeaders,
      openapiVersion,
      jsonSchemaDialect,
      multipartNaming,
      requestBodyCompositionSelection,
      defaultDisabledParameters,
    })

    const [targetKey, clientKey] = clientId.split('/') as [TargetId, ClientId<TargetId>]
    const hasAuthorizationHeader = harRequest.headers.some(({ name }) => name.toLowerCase() === 'authorization')
    // Keep password-only examples runnable while the user is still editing the username.
    const passwordOnlyHeader =
      !configuration && password && !hasAuthorizationHeader
        ? { name: 'Authorization', value: `Basic ${encode(`:${password}`)}` }
        : undefined
    if (passwordOnlyHeader) {
      harRequest.headers.push(passwordOnlyHeader)
      harRequest.headersSize += `${passwordOnlyHeader.name}: ${passwordOnlyHeader.value}\r\n`.length
    }

    const [error, content] = getSnippet(targetKey, clientKey, harRequest, configuration)
    if (error) {
      console.error('[generateCodeSnippet]', error)
      return { content: error.message }
    }

    if (
      !includePreview ||
      !basicScheme ||
      hasAuthorizationHeader ||
      (!hasCredentials && !content.includes(encode(placeholderPair)))
    ) {
      return { content }
    }

    // Generate the preview with synthetic credentials so language-specific escaping cannot reveal real values.
    const { auth: previewAuth, token } = createPreviewAuth(content, auth)
    const previewHeader = { name: 'Authorization', value: `Basic ${token}` }
    const previewRequest = passwordOnlyHeader
      ? {
          ...harRequest,
          headers: harRequest.headers.map((header) => (header === passwordOnlyHeader ? previewHeader : header)),
          headersSize: harRequest.headersSize - passwordOnlyHeader.value.length + previewHeader.value.length,
        }
      : harRequest
    const [, preview] = getSnippet(
      targetKey,
      clientKey,
      previewRequest,
      configuration ? { auth: previewAuth } : undefined,
    )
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
    return displayContent === content ? { content } : { content, displayContent }
  } catch (error) {
    console.error('[generateCodeSnippet]', error)
    return { content: error instanceof CookieSerializationError ? error.message : 'Error generating code snippet' }
  }
}

/** Generate runnable source, or null when a linked sample is unavailable. */
export const generateCodeSnippet = (props: GenerateCodeSnippetProps): string | null =>
  generateSnippet(props, false).content

/** Provide a masked preview alongside the runnable source when Basic credentials are present. */
export const generateCodeSnippetWithPreview = (props: GenerateCodeSnippetProps): GeneratedSnippet =>
  generateSnippet(props, true)
