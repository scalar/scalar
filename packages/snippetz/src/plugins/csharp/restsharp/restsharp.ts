import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import { parseMimeType } from '@scalar/helpers/http/mime-type'
import type { Plugin } from '@scalar/types/snippetz'

import { getBasicAuth } from '@/libs/basic-auth'
import { fileUploadHeaders } from '@/libs/file-upload'
import { joinUrlAndQuery, normalizeMethod } from '@/libs/http'
import { formatJsonText } from '@/libs/json'

/**
 * Maps an HTTP method to a RestSharp `Method` enum member. The enum uses
 * PascalCase members (`Method.Get`, `Method.Post`, ...), so we title-case the
 * method name to cover both the well-known verbs and any custom ones.
 */
const getRestSharpMethod = (method: string): string => {
  const titleCased = method.charAt(0).toUpperCase() + method.slice(1).toLowerCase()
  return `Method.${titleCased}`
}

/**
 * Escapes a value for use inside a regular C# double-quoted string literal.
 * Backslashes and double quotes are escaped, and newlines, carriage returns,
 * and tabs are turned into their escape sequences so values stay on a single
 * line and the generated snippet remains valid C#.
 */
const escapeCSharpString = (text: string): string =>
  text
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll('\n', '\\n')
    .replaceAll('\r', '\\r')
    .replaceAll('\t', '\\t')
    .replaceAll('\u0085', '\\u0085')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029')

/**
 * Wraps text in a C# raw string literal (`"""`), growing the delimiter when the
 * payload itself contains a run of quotes. This keeps multi-line JSON bodies
 * readable without escaping every quote.
 */
const createRawStringLiteral = (text: string): string => {
  let quoteCount = 3
  while (text.includes('"'.repeat(quoteCount))) {
    quoteCount++
  }
  const quotes = '"'.repeat(quoteCount)
  return `${quotes}\n${text}\n${quotes}`
}

/**
 * csharp/restsharp
 */
export const csharpRestsharp: Plugin = {
  target: 'csharp',
  client: 'restsharp',
  title: 'RestSharp',
  generate(request, configuration) {
    // Defaults
    const normalizedRequest = {
      method: 'GET',
      url: '',
      ...request,
    }

    // Normalization
    normalizedRequest.method = normalizeMethod(normalizedRequest.method)
    if (
      !['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS', 'COPY', 'SEARCH', 'MERGE'].includes(
        normalizedRequest.method,
      )
    ) {
      return '// RestSharp does not support this HTTP method. Select HttpClient for a custom method.'
    }

    // Build the full URL, appending the query string with the correct separator
    // (joinUrlAndQuery uses `&` when the URL already carries a query string)
    const url = joinUrlAndQuery(normalizedRequest.url, normalizedRequest.queryString)

    // Derive the host so cookies can be scoped to it (RestSharp requires a domain)
    let host = ''
    try {
      host = new URL(url).host
    } catch {
      // Leave the host empty when the URL cannot be parsed
    }

    const lines: string[] = []

    // Client and request
    lines.push(`var client = new RestClient("${escapeCSharpString(url)}");`)
    lines.push(`var request = new RestRequest("", ${getRestSharpMethod(normalizedRequest.method)});`)

    const auth = getBasicAuth(request, configuration)
    if (auth) {
      lines.push(
        `request.Authenticator = new RestSharp.Authenticators.HttpBasicAuthenticator("${escapeCSharpString(auth.username)}", "${escapeCSharpString(auth.password)}");`,
      )
    }

    // The binary body sets its own Content-Type.
    const file = normalizedRequest.postData?._fileName
    const headers = fileUploadHeaders(normalizedRequest)
    headers.forEach((header) => {
      if (file !== undefined && header.name.toLowerCase() === 'content-type') {
        return
      }
      lines.push(`request.AddHeader("${escapeCSharpString(header.name)}", "${escapeCSharpString(header.value)}");`)
    })

    // Cookies
    normalizedRequest.cookies?.forEach((cookie) => {
      lines.push(
        `request.AddCookie("${escapeCSharpString(cookie.name)}", "${escapeCSharpString(cookie.value)}", "/", "${escapeCSharpString(host)}");`,
      )
    })

    // Body
    if (normalizedRequest.postData) {
      const { mimeType, text, params } = normalizedRequest.postData

      // Compare against the essence so parameterized values (e.g. a `boundary` or
      // `charset`) still match the form, multipart, and octet-stream branches.
      const essence = mimeType ? parseMimeType(mimeType).essence : undefined

      if (file !== undefined) {
        const contentType =
          headers.find(({ name }) => name.toLowerCase() === 'content-type')?.value || 'application/octet-stream'
        lines.push(
          `request.AddBody(System.IO.File.ReadAllBytes("${escapeCSharpString(file)}"), "${escapeCSharpString(contentType)}");`,
        )
      } else if (isJsonMediaType(mimeType)) {
        if (text) {
          let body = text
          try {
            body = formatJsonText(text)
          } catch {
            // Fall back to the raw text if it is not valid JSON
          }
          lines.push(`request.AddStringBody(${createRawStringLiteral(body)}, ContentType.Json);`)
        }
      } else if (essence === 'application/x-www-form-urlencoded' && params) {
        params.forEach((param) => {
          lines.push(
            `request.AddParameter("${escapeCSharpString(param.name)}", "${escapeCSharpString(param.value ?? '')}");`,
          )
        })
      } else if (essence === 'multipart/form-data' && params) {
        params.forEach((param) => {
          if (param.fileName !== undefined) {
            if (param.contentType) {
              lines.push(
                `request.AddFile("${escapeCSharpString(param.name)}", "${escapeCSharpString(param.fileName)}", "${escapeCSharpString(param.contentType)}");`,
              )
            } else {
              lines.push(
                `request.AddFile("${escapeCSharpString(param.name)}", "${escapeCSharpString(param.fileName)}");`,
              )
            }
          } else {
            lines.push(
              `request.AddParameter("${escapeCSharpString(param.name)}", "${escapeCSharpString(param.value ?? '')}");`,
            )
          }
        })
      } else if (essence === 'application/octet-stream' && text) {
        lines.push(
          `request.AddParameter("application/octet-stream", "${escapeCSharpString(text)}", ParameterType.RequestBody);`,
        )
      } else if (text) {
        lines.push(
          `request.AddParameter("${escapeCSharpString(mimeType ?? '')}", "${escapeCSharpString(text)}", ParameterType.RequestBody);`,
        )
      }
    }

    // Execute
    lines.push('var response = await client.ExecuteAsync(request);')

    return lines.join('\n')
  },
}
