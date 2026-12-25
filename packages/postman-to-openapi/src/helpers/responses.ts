import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import type { OpenAPIV3_1 } from '@scalar/openapi-types'

import type { HeaderList, Item, Response } from '@/types'

import { generateUniqueValue } from './generate-unique-value'
import { parseMediaType, readHeader } from './header-utils'
import { inferSchemaFromExample } from './schemas'
import { extractStatusCodesFromTests } from './status-codes'

export const DEFAULT_RESPONSE_DESCRIPTIONS: Record<string, string> = {
  200: 'OK',
  201: 'Created',
  202: 'Accepted',
  204: 'No content',
  301: 'Moved permanently',
  400: 'Bad request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not found',
  409: 'Conflict',
  422: 'Unprocessable entity',
  500: 'Internal server error',
  default: 'Default response',
}

/**
 * Extracts and converts Postman response objects to OpenAPI response objects.
 * Processes response status codes, descriptions, headers, and body content,
 * inferring schemas from example responses when possible.
 *
 * Media-type selection precedence for each response:
 *   1. The saved response's own `Content-Type` header.
 *   2. The request's `Accept` header (passed as `acceptMediaType`, already
 *      narrowed via `pickAcceptMediaType`).
 *   3. `application/json` fallback.
 */
export function extractResponses(
  responses: Response[],
  item?: Item,
  acceptMediaType?: string,
): OpenAPIV3_1.ResponsesObject | undefined {
  // Extract status codes from tests
  const statusCodes = item ? extractStatusCodesFromTests(item) : []

  // Postman saves any number of responses for one status code
  const responsesByStatusCode = new Map<string, Response[]>()
  for (const response of responses) {
    const statusCode = response.code?.toString() || 'default'
    responsesByStatusCode.set(statusCode, [...(responsesByStatusCode.get(statusCode) ?? []), response])
  }

  const responseMap: OpenAPIV3_1.ResponsesObject = {}
  for (const [statusCode, savedResponses] of responsesByStatusCode) {
    const content = extractContent(savedResponses, statusCode, acceptMediaType)
    const headers = savedResponses.map(({ header }) => extractHeaders(header)).filter((header) => header !== undefined)

    responseMap[statusCode] = {
      description: getResponseDescription(savedResponses[0] ?? {}, statusCode),
      headers: headers.length > 0 ? Object.assign({}, ...headers) : undefined,
      ...(content ? { content } : {}),
    }
  }

  // Add status codes from tests if not already present
  const fallbackMediaType = acceptMediaType ?? 'application/json'
  statusCodes.forEach((code) => {
    const codeStr = code.toString()
    if (!responseMap[codeStr]) {
      const hasNoContentStatusCode = hasNoResponseBodyStatusCode(codeStr)
      responseMap[codeStr] = {
        description: getDefaultResponseDescription(codeStr),
        ...(!hasNoContentStatusCode
          ? {
              content: {
                [fallbackMediaType]: {},
              },
            }
          : {}),
      }
    }
  })

  if (Object.keys(responseMap).length === 0) {
    return undefined
  }

  return responseMap
}

/** Collects the saved bodies of one status code by media type, each as an example of its own. */
function extractContent(
  responses: Response[],
  statusCode: string,
  acceptMediaType: string | undefined,
): OpenAPIV3_1.ResponseObject['content'] {
  const hasNoContentStatusCode = hasNoResponseBodyStatusCode(statusCode)
  const examplesByMediaType = new Map<string, { name: string | undefined; value: unknown }[]>()

  for (const response of responses) {
    const hasExplicitBodyExample = response.body !== undefined && response.body !== null && response.body !== ''

    if (hasNoContentStatusCode && hasExplicitBodyExample) {
      console.warn(
        `[postman-to-openapi] Response ${statusCode} usually has no body, but Postman includes a body example. Keeping OpenAPI content.`,
      )
    }

    if (hasNoContentStatusCode && !hasExplicitBodyExample) {
      continue
    }

    const savedContentType = parseMediaType(readHeader(parseResponseHeaders(response.header), 'Content-Type'))
    const mediaType = savedContentType ?? acceptMediaType ?? 'application/json'
    const body = response.body ?? ''
    const value = isJsonMediaType(mediaType) ? tryParseJson(body) : body
    examplesByMediaType.set(mediaType, [
      ...(examplesByMediaType.get(mediaType) ?? []),
      { name: response.name?.trim(), value },
    ])
  }

  if (examplesByMediaType.size === 0) {
    return undefined
  }

  return Object.fromEntries(
    Array.from(examplesByMediaType, ([mediaType, allExamples]) => {
      // Empty bodies say nothing next to a real one
      const withBody = allExamples.filter(({ value }) => value !== '')
      const savedExamples = withBody.length > 0 ? withBody : allExamples.slice(0, 1)
      const examples: Record<string, OpenAPIV3_1.ExampleObject> = {}
      for (const { name, value } of savedExamples) {
        // A single example keeps the name that the rest of the import uses
        const exampleName = (savedExamples.length > 1 && name) || 'default'
        examples[generateUniqueValue(exampleName, (key) => !Object.hasOwn(examples, key))] = { value }
      }

      return [mediaType, { schema: inferSchemaFromExample(...savedExamples.map(({ value }) => value)), examples }]
    }),
  )
}

function getResponseDescription(response: Response, statusCode: string): string {
  const descriptionFromName = extractDescriptionFromName(response.name, statusCode)
  if (descriptionFromName) {
    return descriptionFromName
  }

  if (response.status) {
    return response.status
  }

  return getDefaultResponseDescription(statusCode)
}

function extractDescriptionFromName(name: string | undefined, statusCode: string): string | undefined {
  if (!name) {
    return undefined
  }

  const trimmedName = name.trim()
  const separatorIndex = trimmedName.indexOf('-')
  if (separatorIndex < 0) {
    return undefined
  }

  const code = trimmedName.slice(0, separatorIndex).trim()
  if (!isThreeDigitStatusCode(code) || code !== statusCode) {
    return undefined
  }

  const description = trimmedName.slice(separatorIndex + 1).trim()
  if (!description) {
    return undefined
  }

  return description
}

function getDefaultResponseDescription(statusCode: string): string {
  return DEFAULT_RESPONSE_DESCRIPTIONS[statusCode] ?? DEFAULT_RESPONSE_DESCRIPTIONS.default ?? 'Default response'
}

function isThreeDigitStatusCode(value: string): boolean {
  if (value.length !== 3) {
    return false
  }

  for (const character of value) {
    if (character < '0' || character > '9') {
      return false
    }
  }

  return true
}

const hasNoResponseBodyStatusCode = (statusCode: string): boolean => {
  const numericCode = Number(statusCode)

  if (!Number.isInteger(numericCode)) {
    return false
  }

  return (numericCode >= 100 && numericCode <= 199) || numericCode === 204 || numericCode === 205 || numericCode === 304
}

/** Normalizes Postman's serialized headers for media-type lookup. */
const parseResponseHeaders = (headers: Response['header']): HeaderList => {
  if (typeof headers !== 'string' && !Array.isArray(headers)) {
    return []
  }

  const entries = typeof headers === 'string' ? headers.split(/\r?\n/) : headers
  return entries.flatMap((header) => {
    if (typeof header !== 'string') {
      return [header]
    }

    const separator = header.indexOf(':')
    if (separator < 1) {
      return []
    }

    return [{ key: header.slice(0, separator).trim(), value: header.slice(separator + 1).trim() }]
  })
}

function extractHeaders(headers: Response['header']): { [key: string]: OpenAPIV3_1.HeaderObject } | undefined {
  if (!Array.isArray(headers)) {
    return undefined
  }
  const openapiHeaders: { [key: string]: OpenAPIV3_1.HeaderObject } = {}
  for (const header of headers) {
    if (typeof header === 'string') {
      continue
    }

    openapiHeaders[header.key] = {
      schema: {
        type: 'string',
        examples: [header.value],
      },
    }
  }
  return openapiHeaders
}

function tryParseJson(jsonString: string): unknown {
  try {
    return JSON.parse(jsonString)
  } catch (_e) {
    return jsonString
  }
}
