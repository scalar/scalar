import type { Plugin } from '@scalar/types/snippetz'

import { prepareBrowserRequest } from '@/libs/browser-request'
import { Raw } from '@/libs/javascript'

/** Generates an Angular service that sends a request using HttpClient. */
export const angularHttpclient: Plugin = {
  target: 'angular',
  client: 'httpclient',
  title: 'HttpClient',
  generate(request, configuration) {
    const { url, method, headers, setup, body, withCredentials } = prepareBrowserRequest(request, configuration, 'ts')
    const imports = headers.length ? 'HttpClient, HttpHeaders' : 'HttpClient'
    const options = [
      ...(headers.length ? ['headers,'] : []),
      ...(body === 'null' ? [] : [`body: ${body},`]),
      ...(withCredentials ? ['withCredentials: true,'] : []),
      // A HAR request does not describe the response format. Text also works for APIs that return non-JSON data.
      'responseType: "text",',
    ]
    const requestLines = [
      ...setup,
      ...(setup.length ? [''] : []),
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
