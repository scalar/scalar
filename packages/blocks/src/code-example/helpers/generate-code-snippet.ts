import type { AvailableClient, ClientId, TargetId } from '@scalar/snippetz'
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

const isBasicAuthScheme = (
  scheme: SecuritySchemeObjectSecret,
): scheme is Extract<SecuritySchemeObjectSecret, { type: 'http' }> & { scheme: 'basic' } =>
  scheme.type === 'http' && scheme.scheme === 'basic'

const credentialMask = '••••••••'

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
    const auth = username
      ? { username, password }
      : basicScheme && !password
        ? { username: 'username', password: 'password' }
        : undefined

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
    const passwordOnlyToken = !auth && password && !hasAuthorizationHeader ? encode(`:${password}`) : undefined
    if (passwordOnlyToken) {
      const header = { name: 'Authorization', value: `Basic ${passwordOnlyToken}` }
      harRequest.headers.push(header)
      harRequest.headersSize += header.name.length + header.value.length + ': \r\n'.length
    }

    const [error, content] = getSnippet(targetKey, clientKey, harRequest, auth ? { auth } : undefined)
    if (error) {
      console.error('[generateCodeSnippet]', error)
      return { content: error.message }
    }

    if (!includePreview || hasAuthorizationHeader || (!username && !password)) {
      return { content }
    }

    if (passwordOnlyToken) {
      return { content, displayContent: content.replaceAll(passwordOnlyToken, credentialMask) }
    }

    // Generate the preview using masks as credentials so source escaping cannot expose fragments of the secret.
    // Keep Unicode usernames on the same serialization path as the original.
    const maskedUsername = /\P{ASCII}/u.test(username) ? 'é_SCALAR_BASIC_USER_' : '_SCALAR_BASIC_USER_'
    const passwordMarker = '_SCALAR_BASIC_PASSWORD_'
    const maskedPassword = password ? passwordMarker : ''
    const [, preview] = getSnippet(targetKey, clientKey, harRequest, {
      auth: { username: maskedUsername, password: maskedPassword },
    })
    return {
      content,
      displayContent:
        preview
          ?.replaceAll(encode(`${maskedUsername}:${maskedPassword}`), credentialMask)
          .replaceAll(encodeURIComponent(maskedUsername), credentialMask)
          .replaceAll(maskedUsername, credentialMask)
          .replaceAll(passwordMarker, credentialMask) ?? '',
    }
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
