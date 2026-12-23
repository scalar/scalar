import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import type { Plugin } from '@scalar/types/snippetz'

import { getBasicAuth, withBasicAuthHeader } from '@/libs/basic-auth'
import { prepareRequestHeaders } from '@/libs/cookies'
import { joinUrlAndQuery, normalizeMethod } from '@/libs/http'
import { formatJsonText } from '@/libs/json'
import { multipartFileBoundary, prepareRequest } from '@/libs/prepare-request'
import { escapeSingleQuotes, quoteShellWord } from '@/libs/shell'
import { buildShellBody, quoteShellBoundary, shellBoundarySetup } from '@/libs/shell-body'

/**
 * Pretty-prints a JSON string and falls back to the original value when it
 * cannot be parsed. Keeps the generated snippet readable, mirroring curl.
 */
const prettyPrintJson = (text: string): string => {
  try {
    return formatJsonText(text)
  } catch {
    return text
  }
}

/** Replace unpaired surrogates as UTF-8 encoders do before percent-encoding URL credentials. */
const encodeUserInfo = (value: string): string => encodeURIComponent(value.replace(/[\uD800-\uDFFF]/gu, '\uFFFD'))

/**
 * shell/wget
 */
export const shellWget: Plugin = {
  target: 'shell',
  client: 'wget',
  title: 'Wget',
  generate(request, configuration) {
    // Defaults and normalization. Resolving the method from `request` directly guards
    // against an explicit `method: undefined`, which would otherwise overwrite the default.
    const normalizedRequest = {
      ...request,
      method: normalizeMethod(request?.method),
    }

    const url = joinUrlAndQuery(normalizedRequest.url ?? '', normalizedRequest.queryString)
    const auth = getBasicAuth(request, configuration)
    const [, scheme, authority] = auth ? (/^(https?:\/\/)([^/?#]+)/i.exec(url) ?? []) : []
    // Wget rejects an empty username in URL credentials. Use the header for those requests.
    // URL credentials scope preemptive auth to this origin. Insert them without normalizing the
    // request target, which may contain encoded dot segments or an empty query.
    const urlWithCredentials =
      auth?.username && scheme && authority && URL.canParse(url)
        ? `${scheme}${encodeUserInfo(auth.username)}:${encodeUserInfo(auth.password)}@${authority.slice(authority.lastIndexOf('@') + 1)}${url.slice(scheme.length + authority.length)}`
        : undefined
    const requestUrl = urlWithCredentials ?? url
    // Quote the URL whenever it contains anything the shell could interpret (spaces, query separators, globs, …)
    const isShellSafe = /^[A-Za-z0-9._~:/%@+,=-]*$/.test(requestUrl)
    const urlPart = isShellSafe ? requestUrl : `'${escapeSingleQuotes(requestUrl)}'`

    // Wget runs quietly and writes to stdout so the snippet stays focused on the request
    const parts: string[] = ['wget --quiet', `--method ${quoteShellWord(normalizedRequest.method)}`]

    if (urlWithCredentials) {
      parts.push('--auth-no-challenge')
    }

    const multipart =
      normalizedRequest.postData?._fileName === undefined &&
      normalizedRequest.postData?.mimeType === 'multipart/form-data' &&
      normalizedRequest.postData.params
        ? prepareRequest(normalizedRequest)
        : undefined

    const boundary = multipartFileBoundary(multipart)

    // Headers
    const headers = withBasicAuthHeader(
      multipart?.headers ?? prepareRequestHeaders(normalizedRequest),
      urlWithCredentials ? undefined : configuration,
    )
    if (headers?.length) {
      headers.forEach((header) => {
        const headerValue = quoteShellBoundary(
          `${header.name}: ${header.value}`,
          header.name.toLowerCase() === 'content-type' ? boundary : undefined,
        )
        parts.push(`--header ${headerValue}`)
      })
    }

    // Body
    if (normalizedRequest.postData) {
      const { mimeType, text, params, _fileName } = normalizedRequest.postData

      if (_fileName !== undefined) {
        parts.push(`--body-file='${escapeSingleQuotes(_fileName === '-' ? './-' : _fileName)}'`)
      } else if (isJsonMediaType(mimeType)) {
        if (text) {
          parts.push(`--body-data '${escapeSingleQuotes(prettyPrintJson(text))}'`)
        }
      } else if (mimeType === 'application/octet-stream') {
        parts.push(`--body-data '${escapeSingleQuotes(text ?? '')}'`)
      } else if (mimeType === 'application/x-www-form-urlencoded' && params) {
        // Join all fields into a single body, encoding names and values since wget sends --body-data as the raw request body
        const body = params
          .map((param) => `${encodeURIComponent(param.name)}=${encodeURIComponent(param.value ?? '')}`)
          .join('&')
        parts.push(`--body-data '${escapeSingleQuotes(body)}'`)
      } else if (mimeType === 'multipart/form-data' && params) {
        parts.push('--body-file="$multipart_body"')
      } else if (text) {
        // Fall back to the raw text, pretty-printing it when it happens to be JSON
        parts.push(`--body-data '${escapeSingleQuotes(prettyPrintJson(text))}'`)
      }
    }

    // Wget reads a bare argument starting with `-` as an option, quoted or not, so end the options first.
    parts.push('--output-document', `- ${requestUrl.startsWith('-') ? '-- ' : ''}${urlPart}`)

    const command = parts.join(' \\\n  ')
    return multipart?.body
      ? `${boundary ? shellBoundarySetup : ''}multipart_body=$(mktemp)\ntrap 'rm -f "$multipart_body"' EXIT\n${buildShellBody(multipart.body, boundary)} > "$multipart_body"\n${command}`
      : command
  },
}
