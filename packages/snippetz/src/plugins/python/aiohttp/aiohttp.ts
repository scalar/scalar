import type { HarRequest, Plugin } from '@scalar/types/snippetz'

import { getBasicAuth } from '@/libs/basic-auth'
import { fileUploadHeaders } from '@/libs/file-upload'
import { accumulateRepeatedValue, normalizeMethod, reduceQueryParams } from '@/libs/http'
import { LENGTH_CONSIDERED_AS_SHORT, formatPythonValue, pythonFileBody } from '@/plugins/python/requestsLike'

const indent = (value: string, prefix = '    '): string =>
  value
    .split('\n')
    .map((line) => (line.trim() === '' ? line : `${prefix}${line}`))
    .join('\n')

const formatRequestCall = (clientVar: string, method: string, url: string, args: string[]): string => {
  const urlParam = JSON.stringify(url)
  if (!['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].includes(method)) {
    return `${clientVar}.request(${[JSON.stringify(method), urlParam, ...args].join(', ')})`
  }
  const shortcut = method.toLowerCase()

  if (url.length > LENGTH_CONSIDERED_AS_SHORT) {
    return `${clientVar}.${shortcut}(\n    ${[urlParam, ...args].join(',\n    ')}\n)`
  }

  if (args.length === 0) {
    return `${clientVar}.${shortcut}(${urlParam})`
  }

  return `${clientVar}.${shortcut}(${urlParam},\n    ${args.join(',\n    ')}\n)`
}

/**
 * python/aiohttp
 */
export const pythonAiohttp: Plugin = {
  target: 'python',
  client: 'aiohttp',
  title: 'aiohttp',
  generate(request, configuration) {
    const normalizedRequest: Partial<HarRequest> = {
      url: 'https://example.com',
      method: 'get',
      ...request,
    }

    const method = normalizeMethod(normalizedRequest.method)
    const requestArgs: string[] = []
    const sessionArgs: string[] = []
    const setupLines: string[] = []

    const uploadHeaders = fileUploadHeaders(normalizedRequest)
    if (uploadHeaders.length) {
      const headers = uploadHeaders.reduce<Record<string, string>>((acc, header) => {
        if (!(header.name in acc)) {
          acc[header.name] = header.value
        }

        return acc
      }, {})

      requestArgs.push(`headers=${formatPythonValue(headers)}`)
    }

    if (normalizedRequest.queryString?.length) {
      requestArgs.push(`params=${formatPythonValue(reduceQueryParams(normalizedRequest.queryString))}`)
    }

    if (normalizedRequest.cookies?.length) {
      const cookies = Object.fromEntries(normalizedRequest.cookies.map((cookie) => [cookie.name, cookie.value]))
      sessionArgs.push(`cookies=${formatPythonValue(cookies)}`)
    }

    const auth = getBasicAuth(request, configuration)
    if (auth) {
      requestArgs.push(
        `auth=aiohttp.BasicAuth(${JSON.stringify(auth.username)}, ${JSON.stringify(auth.password)}, encoding="utf-8")`,
      )
    }

    if (normalizedRequest.postData) {
      const { mimeType, text, params, _fileName } = normalizedRequest.postData

      if (_fileName !== undefined) {
        setupLines.push(...pythonFileBody(_fileName, 'payload'))
        requestArgs.push('data=payload')
      } else if (mimeType === 'application/json' && text) {
        try {
          requestArgs.push(`json=${formatPythonValue(JSON.parse(text))}`)
        } catch {
          requestArgs.push(`data=${JSON.stringify(text)}`)
        }
      } else if (mimeType === 'application/octet-stream' && text) {
        requestArgs.push(`data=b"${text}"`)
      } else if (mimeType === 'multipart/form-data' && params) {
        // A FormData with only plain text fields is sent urlencoded unless multipart is requested explicitly.
        const hasFile = params.some((param) => param.fileName !== undefined)
        setupLines.push(hasFile ? 'data = aiohttp.FormData()' : 'data = aiohttp.FormData(default_to_multipart=True)')

        params.forEach((param) => {
          if (param.fileName !== undefined) {
            const addFieldArgs = [
              JSON.stringify(param.name),
              `open(${JSON.stringify(param.fileName)}, "rb")`,
              `filename=${JSON.stringify(param.fileName)}`,
            ]

            if (param.contentType) {
              addFieldArgs.push(`content_type=${JSON.stringify(param.contentType)}`)
            }

            setupLines.push(`data.add_field(${addFieldArgs.join(', ')})`)

            return
          }

          if (param.contentType) {
            setupLines.push(
              `data.add_field(${JSON.stringify(param.name)}, ${JSON.stringify(param.value ?? '')}, content_type=${JSON.stringify(param.contentType)})`,
            )

            return
          }

          setupLines.push(`data.add_field(${JSON.stringify(param.name)}, ${JSON.stringify(param.value ?? '')})`)
        })

        requestArgs.push('data=data')
      } else if (mimeType === 'application/x-www-form-urlencoded' && params) {
        const formData: Record<string, string | string[]> = {}

        params.forEach((param) => {
          accumulateRepeatedValue(formData, param.name, param.value ?? '')
        })

        requestArgs.push(`data=${formatPythonValue(formData)}`)
      } else if (text) {
        requestArgs.push(`data=${JSON.stringify(text)}`)
      }
    }

    const sessionOpen =
      sessionArgs.length === 0
        ? 'async with aiohttp.ClientSession() as session:'
        : `async with aiohttp.ClientSession(\n    ${sessionArgs.join(',\n    ')}\n) as session:`
    const requestCall = formatRequestCall('await session', method, normalizedRequest.url ?? '', requestArgs)
    const bodyLines = [...setupLines, requestCall]

    return `${sessionOpen}\n${indent(bodyLines.join('\n'))}`
  },
}
