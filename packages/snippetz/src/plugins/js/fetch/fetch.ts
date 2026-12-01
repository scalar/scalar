import type { Plugin } from '@scalar/types/snippetz'

import { withBasicAuthHeader } from '@/libs/basic-auth'
import { prepareBrowserRequestHeaders } from '@/libs/browser-request'
import { buildFormData, formDataHeaders, urlSearchParams } from '@/libs/form-data'
import { joinUrlAndQuery, normalizeMethod } from '@/libs/http'
import { Raw, buildFileBody, escapeJsString, formatSetup, objectToString } from '@/libs/javascript'

/**
 * js/fetch
 */
export const jsFetch: Plugin = {
  target: 'js',
  client: 'fetch',
  title: 'Fetch',
  generate(request, configuration) {
    // Defaults
    const normalizedRequest = {
      method: 'GET',
      ...request,
    }

    let prefix = ''

    // Normalization
    normalizedRequest.method = normalizeMethod(normalizedRequest.method)

    // Reset fetch defaults
    const options: Record<string, any> = {
      method: normalizedRequest.method === 'GET' ? undefined : normalizedRequest.method,
    }

    // Query
    const url = joinUrlAndQuery(normalizedRequest.url ?? '', normalizedRequest.queryString)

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

    // Add body
    if (normalizedRequest.postData) {
      const { mimeType, text, params, _fileName } = normalizedRequest.postData

      if (_fileName !== undefined) {
        const upload = buildFileBody(_fileName, 'js')
        prefix = formatSetup(upload.setup)
        options.body = upload.body
      } else if (mimeType === 'application/json' && text) {
        try {
          options.body = new Raw(`JSON.stringify(${objectToString(JSON.parse(text))})`)
        } catch {
          options.body = text
        }
      } else if (mimeType === 'multipart/form-data' && params) {
        prefix = `${buildFormData(params, 'js').join('\n')}\n\n`
        options.body = new Raw('formData')
      } else if (mimeType === 'application/x-www-form-urlencoded' && params) {
        options.body = new Raw(urlSearchParams(params))
      } else {
        options.body = normalizedRequest.postData.text
      }
    }

    prefix = `${formatSetup(setup)}${prefix}`

    // Transform to JSON
    const jsonOptions = Object.keys(options).length ? `, ${objectToString(options)}` : ''

    // Code Template
    return `${prefix}fetch('${escapeJsString(url)}'${jsonOptions})`
  },
}
