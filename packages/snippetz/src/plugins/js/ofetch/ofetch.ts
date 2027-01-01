import type { Plugin } from '@scalar/types/snippetz'

import { withBasicAuthHeader } from '@/libs/basic-auth'
import { prepareBrowserRequestHeaders } from '@/libs/browser-request'
import { buildFormData, formDataHeaders, urlSearchParams } from '@/libs/form-data'
import { normalizeMethod, reduceQueryParams } from '@/libs/http'
import { Raw, buildFileBody, escapeJsString, formatSetup, objectToString } from '@/libs/javascript'

/**
 * js/ofetch
 */
export const jsOfetch: Plugin = {
  target: 'js',
  client: 'ofetch',
  title: 'ofetch',
  generate(request, configuration) {
    // Defaults
    const normalizedRequest = {
      method: 'GET',
      ...request,
    }

    // Normalization
    normalizedRequest.method = normalizeMethod(normalizedRequest.method)

    // Reset fetch defaults
    const options: Record<string, any> = {
      method: normalizedRequest.method === 'GET' ? undefined : normalizedRequest.method,
    }

    // Query
    if (normalizedRequest.queryString?.length) {
      options.query = reduceQueryParams(normalizedRequest.queryString)
    }

    const { headers: cookieHeaders, setup, withCredentials } = prepareBrowserRequestHeaders(normalizedRequest)
    if (withCredentials) {
      options.credentials = 'include'
    }

    // Headers
    const headers = formDataHeaders({
      ...normalizedRequest,
      headers: withBasicAuthHeader(cookieHeaders, configuration),
    })
    if (headers?.length) {
      options.headers = {}
      headers.forEach((header) => {
        options.headers![header.name] = header.value
      })
    }

    // Remove undefined keys
    Object.keys(options).forEach((key) => {
      if (options[key] === undefined) {
        delete options[key]
      }
    })

    let prefix = ''

    // Add body
    if (normalizedRequest.postData) {
      if (normalizedRequest.postData._fileName !== undefined) {
        const upload = buildFileBody(normalizedRequest.postData._fileName, 'js')
        prefix = formatSetup(upload.setup)
        options.body = upload.body
      } else if (normalizedRequest.postData.mimeType === 'multipart/form-data' && normalizedRequest.postData.params) {
        prefix = `${buildFormData(normalizedRequest.postData.params, 'js').join('\n')}\n\n`
        options.body = new Raw('formData')
      } else if (
        normalizedRequest.postData.mimeType === 'application/x-www-form-urlencoded' &&
        normalizedRequest.postData.params
      ) {
        options.body = new Raw(urlSearchParams(normalizedRequest.postData.params))
      } else if (normalizedRequest.postData.text !== undefined) {
        options.body = normalizedRequest.postData.text
      }

      // JSON
      if (
        normalizedRequest.postData._fileName === undefined &&
        normalizedRequest.postData.mimeType === 'application/json' &&
        options.body !== undefined
      ) {
        try {
          options.body = JSON.parse(options.body)
        } catch {
          // Keep the raw text when the payload is not valid JSON.
        }
      }
    }

    prefix = `${formatSetup(setup)}${prefix}`

    // Transform to JSON
    const jsonOptions = Object.keys(options).length ? `, ${objectToString(options)}` : ''

    // Code Template
    return `import { ofetch } from 'ofetch'

${prefix}ofetch('${escapeJsString(normalizedRequest.url ?? '')}'${jsonOptions})`
  },
}
