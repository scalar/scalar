import { createLocalization } from '@scalar/localization'
import type { ApiReferenceTranslationKey } from '@scalar/types/api-reference'

import { schemaTranslations } from '../schema/localization/translations'
import { actionTranslations } from '../shared/action-localization'

/** English labels shared with API Reference, whose provider can supply localized values. */
export const operationTranslations = {
  actions: {
    ...actionTranslations,
    copyEndpointUrl: 'Copy endpoint URL',
    copyEndpointUrlFailed: 'Failed to copy the endpoint URL',
  },
  authentication: {
    detailsRequired: 'Authentication required',
    detailsOptional: 'Authentication optional',
    apiKey: 'API key',
    mutualTLS: 'Mutual TLS',
    apiKeyCookie: 'Send the API key in the “{name}” cookie.',
    apiKeyHeader: 'Send the API key in the “{name}” header.',
    apiKeyQuery: 'Send the API key in the “{name}” query parameter.',
    accepts: 'Accepts',
    allOf: 'all of:',
    optional: 'Auth Optional',
    oneOf: 'one of:',
    required: 'Auth Required',
    requires: 'Requires',
  },
  clientLibraries: {
    searchLabel: 'Search clients',
    changeClient: 'Change code sample language',
  },
  common: {
    streamItem: 'Stream item',
    description: 'Description',
  },
  operation: {
    codeSampleUnavailable: 'No code sample available for this example.',
    codeSample: 'Code sample',
    body: 'Body',
    cookies: 'Cookies',
    headers: 'Headers',
    pathParameters: 'Path Parameters',
    queryParameters: 'Query Parameters',
    request: 'Request',
    requestExample: 'Request example',
    requestBody: 'Request Body',
    responses: 'Responses',
    test: 'Test',
    testRequest: 'Test Request',
    webhook: 'Webhook',
    audience: 'Audience',
    selectedContentType: 'Selected Content Type',
    callbacks: 'Callbacks',
  },
  server: { label: 'Server' },
  response: {
    links: 'Links',
    xmlGenerationLimit:
      'The XML example exceeds the generation limit. Supply a serialized XML example to display the complete payload.',
    xmlGenerationFailed: 'Unable to generate an XML example: {message}',
    exampleResponses: 'Example Responses',
    noBody: 'No Body',
    showSchema: 'Show Schema',
    status: 'Status',
  },
}

const en = { ...operationTranslations, schema: schemaTranslations.en.schema }
type OperationTranslationKey = Extract<
  ApiReferenceTranslationKey,
  {
    [Group in keyof typeof en]: `${Group}.${keyof (typeof en)[Group] & string}`
  }[keyof typeof en]
>

/** Uses English by default and inherits localized values and overrides from the host. */
export const { useLocalization, provideLocalization } = createLocalization<typeof en, OperationTranslationKey>({
  localeTranslations: { en },
  defaultLocale: 'en',
  rtlLocales: new Set(['ar', 'fa', 'he', 'ur']),
  logPrefix: '[@scalar/blocks/operation]',
})
