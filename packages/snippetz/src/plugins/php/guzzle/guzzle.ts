import type { Plugin } from '@scalar/types/snippetz'

import { getBasicAuth } from '@/libs/basic-auth'
import { fileUploadHeaders } from '@/libs/file-upload'
import { hasRepeatedName, joinUrlAndQuery, normalizeMethod, reduceQueryParams } from '@/libs/http'
import { Raw, getCookieDomain, objectToString, openGuzzleUploadFile, parseJsonBody, quotePhpString } from '@/libs/php'

/**
 * php/guzzle
 */
export const phpGuzzle: Plugin = {
  target: 'php',
  client: 'guzzle',
  title: 'Guzzle',
  generate(request, configuration) {
    if (!request) {
      return ''
    }

    const options: Record<string, any> = {}
    const method = normalizeMethod(request.method)
    // Guzzle encodes array query values with indexed names, so a repeated name keeps the query in the URL.
    const keepsQueryInUrl = hasRepeatedName(request.queryString)
    const url = keepsQueryInUrl ? joinUrlAndQuery(request.url || '', request.queryString) : request.url || ''

    // Handle headers
    const requestHeaders = fileUploadHeaders(request)
    if (requestHeaders.length > 0) {
      const headers: Record<string, any> = {}
      requestHeaders.forEach((header) => {
        if (headers[header.name] === undefined) {
          headers[header.name] = header.value
        } else if (Array.isArray(headers[header.name])) {
          headers[header.name].push(header.value)
        } else {
          headers[header.name] = [headers[header.name], header.value]
        }
      })
      options.headers = headers
    }

    // Handle query parameters
    if (!keepsQueryInUrl && request.queryString && request.queryString.length > 0) {
      options.query = reduceQueryParams(request.queryString)
    }

    // Handle cookies: Guzzle only accepts a CookieJarInterface for the `cookies` option
    let cookieJar = ''
    if (request.cookies && request.cookies.length > 0) {
      const cookies: Record<string, string> = {}
      request.cookies.forEach((cookie) => {
        cookies[cookie.name] = cookie.value
      })
      cookieJar = `$jar = \\GuzzleHttp\\Cookie\\CookieJar::fromArray(${objectToString(cookies)}, ${quotePhpString(getCookieDomain(url))});\n\n`
      options.cookies = new Raw('$jar')
    }

    // Handle authentication
    const auth = getBasicAuth(request, configuration)
    if (auth) {
      options.auth = [auth.username, auth.password]
    }

    // Handle request body
    if (request.postData) {
      if (request.postData._fileName !== undefined) {
        options.body = new Raw(openGuzzleUploadFile(request.postData._fileName))
      } else if (request.postData.mimeType === 'application/json') {
        try {
          options.json = parseJsonBody(request.postData.text || '{}')
        } catch (_e) {
          // If JSON parsing fails, use the raw text
          options.body = request.postData.text
        }
      } else if (request.postData.mimeType === 'multipart/form-data') {
        if (request.postData.params) {
          options.multipart = request.postData.params.map((param) => {
            const part: Record<string, any> = {
              name: param.name,
              contents: param.fileName ? new Raw(`fopen(${quotePhpString(param.fileName)}, 'rb')`) : param.value || '',
            }

            if (param.contentType) {
              part.headers = { 'Content-Type': param.contentType }
            }

            return part
          })
        } else if (request.postData.text) {
          try {
            options.form_params = JSON.parse(request.postData.text)
          } catch (_e) {
            options.body = request.postData.text
          }
        }
      } else if (request.postData.mimeType === 'application/x-www-form-urlencoded') {
        if (request.postData.params) {
          if (hasRepeatedName(request.postData.params)) {
            // Guzzle encodes arrays with indexed names, so serialize repeated fields directly.
            options.body = new URLSearchParams(
              request.postData.params.map(({ name, value }) => [name, value ?? '']),
            ).toString()
            const headers = options.headers ?? {}
            if (!Object.keys(headers).some((name) => name.toLowerCase() === 'content-type')) {
              headers['Content-Type'] = 'application/x-www-form-urlencoded'
            }
            options.headers = headers
          } else {
            options.form_params = Object.fromEntries(
              request.postData.params.map(({ name, value }) => [name, value || '']),
            )
          }
        }
      } else {
        // For other mime types (like application/octet-stream), use the raw body
        options.body = request.postData.text
      }
    }

    // Handle compressed responses
    if (
      request.headers &&
      Array.isArray(request.headers) &&
      request.headers.some((h) => h.name === 'Accept-Encoding' && h.value.includes('gzip'))
    ) {
      options.decode_content = true
    }

    // Generate the PHP code
    let code = `$client = new GuzzleHttp\\Client();\n\n${cookieJar}`

    if (Object.keys(options).length > 0) {
      // Format the options array with proper indentation
      const formattedOptions = objectToString(options)
      code += `$response = $client->request(${objectToString(method)}, ${objectToString(url)}, ${formattedOptions});`
    } else {
      code += `$response = $client->request(${objectToString(method)}, ${objectToString(url)});`
    }

    return code
  },
}
