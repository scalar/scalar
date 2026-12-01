import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import type { HarRequest, PluginConfiguration } from '@scalar/types/snippetz'

import { getBasicAuth } from '@/libs/basic-auth'
import { fileUploadHeaders } from '@/libs/file-upload'
import { accumulateRepeatedValue, normalizeMethod, reduceQueryParams } from '@/libs/http'

export const LENGTH_CONSIDERED_AS_SHORT = 40

// Function to convert JavaScript boolean and null values to Python equivalents
function convertToPythonSyntax(str: string): string {
  const replacements = [
    ['true', 'True'],
    ['false', 'False'],
    ['null', 'None'],
  ]

  let result = str
  for (const [jsonVal, pythonVal] of replacements) {
    const patterns = [`(: )${jsonVal}(?=,|\\n)`, `^( +)${jsonVal}(?=,|\\n)`]

    for (const pattern of patterns) {
      result = result.replace(new RegExp(pattern, 'gm'), `$1${pythonVal}`)
    }
  }

  return result
}

export function formatPythonValue(value: unknown, indentation = 4): string {
  if (typeof value === 'boolean') {
    return value ? 'True' : 'False'
  }

  return convertToPythonSyntax(
    JSON.stringify(value, null, 2)
      .split('\n')
      .map((line, index) => (index === 0 ? line : ' '.repeat(indentation) + line))
      .join('\n'),
  )
}

export function requestsLikeGenerate(
  clientVar: string,
  request?: Partial<HarRequest>,
  configuration?: PluginConfiguration,
  library: 'requests' | 'httpx' = 'requests',
): string {
  // Normalize request with defaults
  const normalizedRequest = {
    url: 'https://example.com',
    method: 'get',
    ...request,
  }

  // Normalize method to lowercase for requests library
  const wireMethod = normalizeMethod(normalizedRequest.method)
  const method = wireMethod.toLowerCase()

  // Build options object
  const options: Record<string, any> = {}

  // Add headers if present
  const headers = fileUploadHeaders(normalizedRequest)
  if (headers.length) {
    options.headers = headers.reduce<Record<string, string>>((acc, header) => {
      if (!(header.name in acc)) {
        acc[header.name] = header.value
      }
      return acc
    }, {})
  }

  // Add query parameters if present
  if (normalizedRequest.queryString?.length) {
    options.params = reduceQueryParams(normalizedRequest.queryString)
  }

  // Add cookies if present
  if (normalizedRequest.cookies?.length) {
    options.cookies = Object.fromEntries(normalizedRequest.cookies.map((c) => [c.name, c.value]))
  }

  // Add auth if present
  const auth = getBasicAuth(request, configuration)
  if (auth) {
    options.auth = [auth.username, auth.password]
  }

  const fileName = normalizedRequest.postData?._fileName
  const bodySetup = fileName === undefined ? '' : `${pythonFileBody(fileName, 'payload').join('\n')}\n\n`
  const fileArgument = library === 'httpx' ? 'content' : 'data'

  // Handle request body
  if (normalizedRequest.postData) {
    const { mimeType, text, params } = normalizedRequest.postData

    if (fileName !== undefined) {
      options[fileArgument] = 'payload'
    } else if (isJsonMediaType(mimeType) && text) {
      try {
        options.json = JSON.parse(text)
      } catch {
        options.data = text
      }
    } else if (mimeType === 'application/octet-stream' && text) {
      options.data = text // Store raw text, we'll handle the b"..." formatting later
    } else if (mimeType === 'multipart/form-data' && params) {
      const files: string[] = []
      const formData: Record<string, string | string[]> = {}
      const textFields: string[] = []

      params.forEach((param) => {
        if (param.fileName !== undefined) {
          const name = JSON.stringify(param.name)
          const fileName = JSON.stringify(param.fileName)
          const file = `open(${fileName}, "rb")`

          if (param.contentType) {
            const contentType = JSON.stringify(param.contentType)
            files.push(`(${name}, (${fileName}, ${file}, ${contentType}))`)
          } else {
            files.push(`(${name}, ${file})`)
          }
        } else if (param.value !== undefined) {
          if (param.contentType) {
            const name = JSON.stringify(param.name)
            const value = JSON.stringify(param.value)
            const contentType = JSON.stringify(param.contentType)

            files.push(`(${name}, (None, ${value}, ${contentType}))`)
          } else {
            accumulateRepeatedValue(formData, param.name, param.value)
            textFields.push(`(${JSON.stringify(param.name)}, (None, ${JSON.stringify(param.value)}))`)
          }
        }
      })

      if (!files.length) {
        // Without a file part, requests and httpx would send `data` as a urlencoded form,
        // so plain text fields go through `files` to keep the body multipart.
        if (textFields.length) {
          options.files = textFields
        }
      } else {
        options.files = files
        if (Object.keys(formData).length) {
          options.data = formData
        }
      }
    } else if (mimeType === 'application/x-www-form-urlencoded' && params) {
      const formData: Record<string, string | string[]> = {}
      params.forEach((param) => {
        accumulateRepeatedValue(formData, param.name, param.value ?? '')
      })
      options.data = formData
    } else if (text) {
      // Any other body (text/plain, application/xml, …) is sent as it is
      options.data = text
    }
  }

  // HTTPX accepts raw request bodies through content; data is reserved for form fields.
  if (library === 'httpx' && typeof options.data === 'string') {
    options.content = options.data
    delete options.data
  }

  // Format all parameters
  const formattedParams: string[] = []

  // Format URL based on length
  const urlParam = JSON.stringify(normalizedRequest.url)
  if (normalizedRequest.url.length > LENGTH_CONSIDERED_AS_SHORT) {
    formattedParams.push(urlParam)
  } else {
    // Will be handled in the return statement for short URLs
    formattedParams.push('')
  }

  // Format options
  for (const [key, value] of Object.entries(options)) {
    if (fileName !== undefined && key === fileArgument) {
      formattedParams.push(`${key}=${value}`)
    } else if (key === 'auth') {
      // Requests encodes strings as Latin-1. Passing bytes lets it send UTF-8 credentials.
      const encoding = library === 'requests' ? '.encode("utf-8")' : ''
      formattedParams.push(`auth=(${JSON.stringify(value[0])}${encoding}, ${JSON.stringify(value[1])}${encoding})`)
    } else if (key === 'files') {
      const filesTuples = value.map((tuple: string) => `      ${tuple}`)
      const filesStr = '[\n' + filesTuples.join(',\n') + '\n    ]'
      formattedParams.push(`${key}=${filesStr}`)
    } else if (key === 'json') {
      const jsonString = formatPythonValue(value)
      formattedParams.push(`${key}=${jsonString}`)
    } else if (
      (key === 'data' || key === 'content') &&
      normalizedRequest.postData?.mimeType === 'application/octet-stream'
    ) {
      // Special handling for binary data
      formattedParams.push(`${key}=b"${value}"`)
    } else {
      const str = formatPythonValue(value)
      formattedParams.push(`${key}=${str}`)
    }
  }

  // HTTPX convenience methods for these verbs do not accept request bodies.
  const requiresGenericRequest =
    library === 'httpx' &&
    ['GET', 'DELETE', 'HEAD', 'OPTIONS'].includes(wireMethod) &&
    ['json', 'data', 'content', 'files'].some((key) => key in options)
  if (requiresGenericRequest || !['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].includes(wireMethod)) {
    return `${bodySetup}${clientVar}.request(${[JSON.stringify(wireMethod), urlParam, ...formattedParams.slice(1)].join(', ')})`
  }

  // Build the final request string with conditional URL formatting
  if (normalizedRequest.url.length > LENGTH_CONSIDERED_AS_SHORT) {
    return `${bodySetup}${clientVar}.${method}(\n    ${formattedParams.join(',\n    ')}\n)`
  }

  // For short URLs with no additional parameters, return a single-line format
  if (formattedParams.length <= 1) {
    return `${clientVar}.${method}(${urlParam})`
  }

  // For short URLs with parameters, maintain the multi-line format
  return `${bodySetup}${clientVar}.${method}(${urlParam}${formattedParams.length > 1 ? ',' : ''}\n    ${formattedParams.slice(1).join(',\n    ')}\n)`
}

/** Read bytes without retaining an open file handle in the generated Python example. */
export const pythonFileBody = (fileName: string, variable: string): string[] => [
  `with open(${JSON.stringify(fileName)}, "rb") as file:`,
  `    ${variable} = file.read()`,
]
