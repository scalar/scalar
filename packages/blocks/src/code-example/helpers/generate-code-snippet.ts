import type { AvailableClient } from '@scalar/snippetz'
import type { MultipartNaming } from '@scalar/types/api-reference'
import { generateCodeSample } from '@scalar/workspace-store/helpers/generate-code-sample'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { SecuritySchemeObjectSecret } from '@scalar/workspace-store/request-example'
import type { XScalarCookie } from '@scalar/workspace-store/schemas/extensions/general/x-scalar-cookies'
import type { XCodeSample } from '@scalar/workspace-store/schemas/extensions/operation'
import type { OperationObject, ServerObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import { type CustomCodeSampleId, getCustomClientIds } from './generate-client-options'
import { getDefaultHeaderOptions } from './operation-to-har'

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
  if (!clientId) {
    return { content: '' }
  }

  try {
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
  } catch (error) {
    console.error('[generateCodeSnippet]', error)
    return { content: 'Error generating code snippet' }
  }

  const { ok, content, displayContent, error } = generateCodeSample(
    {
      clientId: clientId as AvailableClient,
      operation,
      method,
      path,
      example,
      contentType,
      server,
      securitySchemes,
      globalCookies,
      includeDefaultHeaders,
      openapiVersion,
      jsonSchemaDialect,
      multipartNaming,
      requestBodyCompositionSelection,
      defaultDisabledParameters,
      defaultHeaderOptions: getDefaultHeaderOptions(),
    },
    includePreview,
  )
  if (!ok) {
    console.error('[generateCodeSnippet]', error)
  }
  return displayContent === undefined ? { content } : { content, displayContent }
}

/** Generate runnable source, or null when a linked sample is unavailable. */
export const generateCodeSnippet = (props: GenerateCodeSnippetProps): string | null =>
  generateSnippet(props, false).content

/** Provide a masked preview alongside the runnable source when Basic credentials are present. */
export const generateCodeSnippetWithPreview = (props: GenerateCodeSnippetProps): GeneratedSnippet =>
  generateSnippet(props, true)
