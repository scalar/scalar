import type { HarRequest, Plugin } from '@scalar/types/snippetz'

import { getBasicAuth } from '@/libs/basic-auth'
import { collectHeaders, joinUrlAndQuery, normalizeMethod, normalizeUrl } from '@/libs/http'
import { formatJsonText } from '@/libs/json'

type BodySection = {
  imports: Set<string>
  setupLines: string[]
  requestBody: string
  needsMultipartContentTypeHeader: boolean
}

const formatImport = (entry: string): string => {
  if (entry.includes(' ')) {
    return entry
  }

  return goString(entry)
}

const goString = (value: string): string => JSON.stringify(value)

const toPrettyJson = (text?: string): string => {
  if (text === undefined) {
    return ''
  }

  try {
    return formatJsonText(text)
  } catch {
    return text
  }
}

const canUseRawStringLiteral = (value: string): boolean => {
  return !value.includes('`')
}

const toGoStringLiteral = (value: string, preferRawLiteral = false): string => {
  if (preferRawLiteral && canUseRawStringLiteral(value)) {
    return `\`${value}\``
  }

  return goString(value)
}

const buildBodySection = (postData: HarRequest['postData']): BodySection => {
  const imports = new Set<string>()

  if (!postData) {
    return {
      imports,
      setupLines: [],
      requestBody: 'nil',
      needsMultipartContentTypeHeader: false,
    }
  }

  if (postData._fileName !== undefined) {
    imports.add('bytes').add('os')
    return {
      imports,
      setupLines: [
        `payload, err := os.ReadFile(${goString(postData._fileName)})`,
        'if err != nil {',
        '\tpanic(err)',
        '}',
      ],
      requestBody: 'bytes.NewReader(payload)',
      needsMultipartContentTypeHeader: false,
    }
  }

  if (postData.mimeType === 'application/x-www-form-urlencoded' && postData.params?.length) {
    imports.add('neturl "net/url"')
    imports.add('strings')

    return {
      imports,
      setupLines: [
        // Values.Encode sorts keys, so encode each pair without grouping repeated names.
        'postData := strings.Join([]string{',
        ...postData.params.map(
          (param) =>
            `\tneturl.QueryEscape(${goString(param.name)}) + "=" + neturl.QueryEscape(${goString(param.value ?? '')}),`,
        ),
        '}, "&")',
      ],
      requestBody: 'strings.NewReader(postData)',
      needsMultipartContentTypeHeader: false,
    }
  }

  if (postData.mimeType === 'multipart/form-data' && postData.params?.length) {
    imports.add('bytes')
    imports.add('mime/multipart')

    const setupLines: string[] = ['payload := &bytes.Buffer{}', 'writer := multipart.NewWriter(payload)']
    const hasFile = postData.params.some((param) => param.fileName !== undefined)
    let hasDeclaredPart = false
    let hasDeclaredFile = false

    if (hasFile) {
      imports.add('os')
      imports.add('io')
    }

    postData.params.forEach((param) => {
      setupLines.push('')

      if (param.fileName !== undefined) {
        setupLines.push(
          `part, _ ${hasDeclaredPart ? '=' : ':='} writer.CreateFormFile(${goString(param.name)}, ${goString(param.fileName)})`,
        )
        setupLines.push('')
        setupLines.push(`f, _ ${hasDeclaredFile ? '=' : ':='} os.Open(${goString(param.fileName)})`)
        setupLines.push('defer f.Close()')
        setupLines.push('')
        setupLines.push('_, _ = io.Copy(part, f)')
        hasDeclaredPart = true
        hasDeclaredFile = true
      } else {
        setupLines.push(`_ = writer.WriteField(${goString(param.name)}, ${goString(param.value ?? '')})`)
      }
    })

    setupLines.push('writer.Close()')

    return {
      imports,
      setupLines,
      requestBody: 'payload',
      needsMultipartContentTypeHeader: true,
    }
  }

  imports.add('strings')
  const payload = postData.mimeType === 'application/json' ? toPrettyJson(postData.text) : (postData.text ?? '')

  return {
    imports,
    setupLines: [
      `payload := strings.NewReader(${toGoStringLiteral(payload, postData.mimeType === 'application/json')})`,
    ],
    requestBody: 'payload',
    needsMultipartContentTypeHeader: false,
  }
}

const buildImports = (bodyImports: Set<string>): string[] => {
  return Array.from(new Set(['fmt', 'io', 'net/http', ...bodyImports])).sort()
}

/**
 * go/native
 */
export const goNative: Plugin = {
  target: 'go',
  client: 'native',
  title: 'NewRequest',
  generate(request, configuration) {
    if (!request) {
      return ''
    }

    const method = normalizeMethod(request.method)
    const fullUrl = normalizeUrl(joinUrlAndQuery(request.url ?? '', request.queryString))
    const headers = collectHeaders(request.headers, request.cookies, request.postData)
    const bodySection = buildBodySection(request.postData)
    const imports = buildImports(bodySection.imports)

    const lines: string[] = [
      'package main',
      '',
      'import (',
      ...imports.map((entry) => `\t${formatImport(entry)}`),
      ')',
      '',
      'func main() {',
      `\trequestUrl := ${goString(fullUrl)}`,
      '',
      ...bodySection.setupLines.map((line) => (line ? `\t${line}` : '')),
    ]

    if (bodySection.setupLines.length) {
      lines.push('')
    }

    lines.push(`\treq, _ := http.NewRequest(${goString(method)}, requestUrl, ${bodySection.requestBody})`)
    lines.push('')

    if (bodySection.needsMultipartContentTypeHeader) {
      lines.push('\treq.Header.Set("Content-Type", writer.FormDataContentType())')
    }

    const auth = getBasicAuth(request, configuration)
    if (auth) {
      lines.push(`\treq.SetBasicAuth(${goString(auth.username)}, ${goString(auth.password)})`)
    }

    headers.forEach((header) => {
      lines.push(`\treq.Header.Add(${goString(header.name)}, ${goString(header.value)})`)
    })

    if (bodySection.needsMultipartContentTypeHeader || headers.length || auth) {
      lines.push('')
    }

    lines.push('\tres, _ := http.DefaultClient.Do(req)')
    lines.push('')
    lines.push('\tdefer res.Body.Close()')
    lines.push('\tbody, _ := io.ReadAll(res.Body)')
    lines.push('')
    lines.push('\tfmt.Println(res)')
    lines.push('\tfmt.Println(string(body))')
    lines.push('')
    lines.push('}')

    return lines.join('\n')
  },
}
