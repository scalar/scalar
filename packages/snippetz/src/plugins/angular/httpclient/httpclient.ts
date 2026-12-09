import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import type { Plugin } from '@scalar/types/snippetz'

import { prepareBrowserRequest } from '@/libs/browser-request'
import { Raw } from '@/libs/javascript'

/** Compare the JSON source with its serialized form, ignoring whitespace between tokens. */
const matchesSerializedJson = (text: string, serialized: string): boolean => {
  let serializedIndex = 0
  let inString = false
  let escaped = false

  for (const character of text) {
    if (!inString && (character === ' ' || character === '\t' || character === '\n' || character === '\r')) {
      continue
    }

    if (!serialized.startsWith(character, serializedIndex)) {
      return false
    }
    serializedIndex += character.length

    if (character === '"' && !escaped) {
      inString = !inString
    }
    escaped = inString && character === '\\' && !escaped
  }

  return serializedIndex === serialized.length
}

/** Emit a literal only when Angular can serialize it without changing the JSON payload. */
const formatJsonBody = (text: string): string | undefined => {
  try {
    const value: unknown = JSON.parse(text)
    // HttpClient sends strings verbatim and treats null as an absent body.
    if (value === null || typeof value === 'string') {
      return undefined
    }

    const serialized = JSON.stringify(value)
    // Preserve values that a round trip would rewrite, such as large numbers or duplicate keys.
    // A literal __proto__ key sets the prototype instead of becoming an enumerable property.
    if (!serialized.includes('"__proto__":') && matchesSerializedJson(text, serialized)) {
      return JSON.stringify(value, null, 2)
    }
  } catch {
    // Keep malformed or deeply nested input as the original request body.
  }
  return undefined
}

/** Generates an Angular service that sends a request using HttpClient. */
export const angularHttpclient: Plugin = {
  target: 'angular',
  client: 'httpclient',
  title: 'HttpClient',
  generate(request, configuration) {
    const { url, method, headers, setup, body, withCredentials } = prepareBrowserRequest(request, configuration, 'ts')
    const text = request?.postData?.text
    const mediaType = headers.find(({ name }) => name.toLowerCase() === 'content-type')?.value
    const jsonBody =
      text !== undefined && body === JSON.stringify(text) && typeof mediaType === 'string' && isJsonMediaType(mediaType)
        ? formatJsonBody(text)
        : undefined
    const bodySetup = jsonBody === undefined ? [] : `const body = ${jsonBody};`.split('\n')
    const bodyExpression = jsonBody === undefined ? body : 'body'

    const imports = headers.length ? 'HttpClient, HttpHeaders' : 'HttpClient'
    const options = [
      ...(headers.length ? ['headers,'] : []),
      ...(bodyExpression === 'null' ? [] : [bodyExpression === 'body' ? 'body,' : `body: ${bodyExpression},`]),
      ...(withCredentials ? ['withCredentials: true,'] : []),
      // A HAR request does not describe the response format. Text also works for APIs that return non-JSON data.
      'responseType: "text",',
    ]
    const requestLines = [
      ...setup,
      ...bodySetup,
      ...(setup.length || bodySetup.length ? [''] : []),
      ...(headers.length
        ? [
            'const headers = new HttpHeaders()',
            ...headers.map(({ name, value }, index) => {
              const headerValue = value instanceof Raw ? value.value : JSON.stringify(value)
              const end = index === headers.length - 1 ? ';' : ''
              return `  .append(${JSON.stringify(name)}, ${headerValue})${end}`
            }),
            '',
          ]
        : []),
      'this.http',
      `  .request(${JSON.stringify(method)}, ${JSON.stringify(url)}, {`,
      ...options.map((option) => `    ${option}`),
      '  })',
      '  .subscribe((response) => console.log(response));',
    ]
    return [
      `import { ${imports} } from "@angular/common/http";`,
      'import { inject, Injectable } from "@angular/core";',
      '',
      '@Injectable({ providedIn: "root" })',
      'export class ApiService {',
      '  private readonly http = inject(HttpClient);',
      '',
      '  sendRequest(): void {',
      ...requestLines.map((line) => (line ? `    ${line}` : '')),
      '  }',
      '}',
    ].join('\n')
  },
}
