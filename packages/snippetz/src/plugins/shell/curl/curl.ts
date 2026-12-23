import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import { isStreamingContentType } from '@scalar/helpers/http/is-streaming-content-type'
import type { Plugin } from '@scalar/types/snippetz'

import { getBasicAuth } from '@/libs/basic-auth'
import { prepareRequestHeaders } from '@/libs/cookies'
import { joinUrlAndQuery, normalizeMethod } from '@/libs/http'
import { multipartFileBoundary, prepareRequest } from '@/libs/prepare-request'
import { escapeSingleQuotes, quoteShellWord } from '@/libs/shell'
import { buildShellBody, quoteShellBoundary, shellBoundarySetup } from '@/libs/shell-body'

/** cURL treats a leading @ as a file reference with both --data and --data-binary. */
const formatInlineData = (text: string, flag = '--data'): string =>
  `${text.startsWith('@') ? '--data-raw' : flag} '${escapeSingleQuotes(text)}'`

/**
 * shell/curl
 */
export const shellCurl: Plugin = {
  target: 'shell',
  client: 'curl',
  title: 'Curl',
  generate(request, configuration) {
    // Defaults
    const normalizedRequest = {
      method: 'GET',
      ...request,
    }

    // Normalization
    normalizedRequest.method = normalizeMethod(normalizedRequest.method)

    // Build curl command parts
    const parts: string[] = ['curl']

    const url = joinUrlAndQuery(normalizedRequest.url ?? '', normalizedRequest.queryString)
    // Quote the URL whenever it contains anything the shell could interpret (spaces, query separators, globs, …)
    const isShellSafe = /^[A-Za-z0-9._~:/%@+,=-]*$/.test(url)
    const urlPart = isShellSafe ? url : `'${escapeSingleQuotes(url)}'`
    // cURL reads a bare argument starting with `-` as an option, quoted or not, so pass such URLs through --url.
    parts[0] = url.startsWith('-') ? `curl --url ${urlPart}` : `curl ${urlPart}`

    // curl reads `[]` (ranges) and `{}` (sets) in a URL as its own globbing syntax, no matter how the shell
    // quotes them. Square brackets always break curl (`filter[id]=1` throws "bad range"), so disable globbing
    // whenever they appear. Curly braces in the path are almost always placeholders like `/users/{id}` that you
    // replace before running, so we leave those to avoid adding the flag to nearly every snippet — but braces in
    // the query string are real glob sets (`?ids={1,2,3}` fans out into three requests), so disable it there.
    const queryStart = url.indexOf('?')
    const queryPart = queryStart === -1 ? '' : url.slice(queryStart)
    if (/[[\]]/.test(url) || /[{}]/.test(queryPart)) {
      parts.push('--globoff')
    }

    // Whether GET has to be explicit depends on the body options below, so remember where --request belongs.
    const requestIndex = parts.length

    // Basic Auth
    const auth = getBasicAuth(request, configuration)
    if (auth) {
      const authValue = escapeSingleQuotes(`${auth.username}:${auth.password}`)
      parts.push(`--user '${authValue}'`)
    }

    // cURL has its own form grammar inside the shell argument. Serialize explicitly
    // when quoted filenames or typed literal values could be interpreted as directives.
    const multipart =
      normalizedRequest.postData?._fileName === undefined &&
      normalizedRequest.postData?.mimeType === 'multipart/form-data' &&
      normalizedRequest.postData.params?.some(
        (param) =>
          /[;=",\r\n]/.test(param.name) ||
          (param.fileName !== undefined
            ? /[;,"\\\r\n]/.test(param.fileName)
            : Boolean(param.contentType) && (/^[@<"]/.test(param.value ?? '') || /[;]/.test(param.value ?? ''))),
      )
        ? prepareRequest(normalizedRequest)
        : undefined

    const boundary = multipartFileBoundary(multipart)

    // Headers
    const headers = multipart?.headers ?? prepareRequestHeaders(normalizedRequest)
    if (headers?.length) {
      headers.forEach((header) => {
        if (header.name.toLowerCase() === 'cookie' && normalizedRequest.cookies?.length) {
          parts.push(`--cookie '${escapeSingleQuotes(header.value)}'`)
          return
        }
        const headerValue = quoteShellBoundary(
          `${header.name}: ${header.value}`,
          header.name.toLowerCase() === 'content-type' ? boundary : undefined,
        )
        parts.push(`--header ${headerValue}`)
      })

      // Add compressed flag if Accept-Encoding header includes compression
      const acceptEncoding = headers.find((header) => header.name.toLowerCase() === 'accept-encoding')
      if (acceptEncoding && /gzip|deflate/.test(acceptEncoding.value)) {
        parts.push('--compressed')
      }
    }

    // Body
    const bodyIndex = parts.length
    if (normalizedRequest.postData) {
      if (normalizedRequest.postData._fileName !== undefined) {
        // With cURL's @ syntax, a path of "-" means stdin.
        const filePath = normalizedRequest.postData._fileName === '-' ? './-' : normalizedRequest.postData._fileName
        parts.push(`--data-binary '@${escapeSingleQuotes(filePath)}'`)
      } else if (isJsonMediaType(normalizedRequest.postData.mimeType)) {
        // Pretty print JSON data
        if (normalizedRequest.postData.text) {
          try {
            const jsonData = JSON.parse(normalizedRequest.postData.text)
            const prettyJson = JSON.stringify(jsonData, null, 2)
            parts.push(formatInlineData(prettyJson))
          } catch {
            // If JSON parsing fails, use the original text
            parts.push(formatInlineData(normalizedRequest.postData.text))
          }
        }
      } else if (
        isStreamingContentType(normalizedRequest.postData.mimeType ?? '') ||
        normalizedRequest.postData.mimeType === 'application/octet-stream'
      ) {
        parts.push(formatInlineData(normalizedRequest.postData.text ?? '', '--data-binary'))
      } else if (
        normalizedRequest.postData.mimeType === 'application/x-www-form-urlencoded' &&
        normalizedRequest.postData.params
      ) {
        // Handle URL-encoded form data
        normalizedRequest.postData.params.forEach((param) => {
          const escapedValue = escapeSingleQuotes(param.value ?? '')
          const encodedName = encodeURIComponent(param.name)
          const escapedName = escapeSingleQuotes(encodedName)
          parts.push(`--data-urlencode '${escapedName}=${escapedValue}'`)
        })
      } else if (normalizedRequest.postData.mimeType === 'multipart/form-data' && normalizedRequest.postData.params) {
        if (multipart) {
          parts.push('--data-binary @-')
        } else {
          // Handle multipart form data
          normalizedRequest.postData.params.forEach((param) => {
            const escapedName = escapeSingleQuotes(param.name)
            const multipartValueSuffix = param.contentType ? `;type=${param.contentType}` : ''
            if (param.fileName !== undefined) {
              const escapedFileName = escapeSingleQuotes(`${param.fileName}${multipartValueSuffix}`)
              parts.push(`--form '${escapedName}=@${escapedFileName}'`)
            } else {
              const rawValue = param.value ?? ''
              // Pretty-print parts whose contentType is JSON so the snippet stays readable,
              // mirroring what we already do for `--data` JSON bodies above.
              const isJsonPart = isJsonMediaType(param.contentType)
              let displayValue = rawValue
              if (isJsonPart && rawValue) {
                try {
                  displayValue = JSON.stringify(JSON.parse(rawValue), null, 2)
                } catch {
                  // Fall back to the raw value if it is not valid JSON.
                }
              }
              const escapedValue = escapeSingleQuotes(`${displayValue}${multipartValueSuffix}`)
              if (
                !param.contentType &&
                (displayValue.startsWith('@') || displayValue.startsWith('<') || displayValue.includes(';'))
              ) {
                parts.push(`--form-string '${escapedName}=${escapeSingleQuotes(displayValue)}'`)
              } else {
                parts.push(`--form '${escapedName}=${escapedValue}'`)
              }
            }
          })
        }
      } else {
        // Try to parse and pretty print if it's JSON, otherwise use raw text
        try {
          const jsonData = JSON.parse(normalizedRequest.postData.text ?? '')
          const prettyJson = JSON.stringify(jsonData, null, 2)
          parts.push(formatInlineData(prettyJson))
        } catch {
          parts.push(formatInlineData(normalizedRequest.postData.text ?? ''))
        }
      }
    }

    // cURL defaults to POST when it sends data, so keep GET explicit whenever there is a body option.
    if (normalizedRequest.method !== 'GET' || parts.length > bodyIndex) {
      parts.splice(requestIndex, 0, `--request ${quoteShellWord(normalizedRequest.method)}`)
    }

    const command = parts.join(' \\\n  ')
    return multipart?.body
      ? `${boundary ? shellBoundarySetup : ''}${buildShellBody(multipart.body, boundary)} | ${command}`
      : command
  },
}
