import { describe, expect, it } from 'vitest'

import { AVAILABLE_CLIENTS, snippetz } from '@/index'

describe('httpclient', () => {
  it('generates an injectable service for the registered Angular client', () => {
    expect(AVAILABLE_CLIENTS).toContain('angular/httpclient')
    expect(
      snippetz().print('angular', 'httpclient', { url: 'https://example.com/items' }),
    ).toBe(`import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";

@Injectable({ providedIn: "root" })
export class ApiService {
  private readonly http = inject(HttpClient);

  sendRequest(): void {
    this.http
      .request("GET", "https://example.com/items", {
        responseType: "text",
      })
      .subscribe((response) => console.log(response));
  }
}`)
  })

  it('preserves repeated headers and encoded query values while emitting a JSON object', () => {
    const snippet = snippetz().print('angular', 'httpclient', {
      method: 'post',
      url: 'https://example.com/items?sort=created',
      queryString: [
        { name: 'filter', value: 'a+b' },
        { name: 'filter', value: 'c&d' },
      ],
      headers: [
        { name: 'X-Value', value: 'a"b' },
        { name: 'x-value', value: 'c' },
      ],
      postData: { mimeType: 'application/json', text: '{"message":"hello"}' },
    })

    expect(snippet).toContain(`const body = {
      "message": "hello"
    };`)
    expect(snippet).toContain(`const headers = new HttpHeaders()
      .append("X-Value", "a\\"b")
      .append("x-value", "c")
      .append("Content-Type", "application/json");`)
    expect(snippet).toContain(`.request("POST", "https://example.com/items?sort=created&filter=a%2Bb&filter=c%26d", {
        headers,
        body,
        responseType: "text",
      })`)
  })

  it('emits an array for a JSON suffix media type with parameters', () => {
    const snippet = snippetz().print('angular', 'httpclient', {
      method: 'POST',
      url: 'https://example.com/items',
      headers: [{ name: 'Content-Type', value: 'Application/Example+JSON; charset=utf-8' }],
      postData: { mimeType: 'application/octet-stream', text: '[ "hello world", 2 ]' },
    })

    expect(snippet).toContain(`const body = [
      "hello world",
      2
    ];`)
    expect(snippet).toContain('        body,')
  })

  it('preserves escaped string content while ignoring whitespace between JSON tokens', () => {
    const body = { message: 'She said "hello world" 🎉', folder: 'C:\\Project files\\' }
    const snippet = snippetz().print('angular', 'httpclient', {
      method: 'POST',
      url: 'https://example.com/items',
      postData: { mimeType: 'application/json', text: ` \r\n${JSON.stringify(body, null, '\t')}\t\n` },
    })

    expect(snippet).toContain(String.raw`const body = {
      "message": "She said \"hello world\" 🎉",
      "folder": "C:\\Project files\\"
    };`)
    expect(snippet).toContain('        body,')
  })

  it.each([
    ['application/json', '"hello"'],
    ['application/json', 'null'],
    ['application/json', '{"number":9007199254740993}'],
    ['application/json', '{"key":1,"key":2}'],
    ['application/json', '{"__proto__":{"key":1}}'],
    ['application/json', '{malformed}'],
    ['text/plain', '{"key":1}'],
  ])('preserves the original %s text %s when a literal would change it', (mimeType, text) => {
    const snippet = snippetz().print('angular', 'httpclient', {
      method: 'POST',
      url: 'https://example.com/items',
      postData: { mimeType, text },
    })

    expect(snippet).toContain(`        body: ${JSON.stringify(text)},`)
  })

  it('uses the browser cookie store and includes credentials for cookie requests', () => {
    const snippet = snippetz().print('angular', 'httpclient', {
      url: 'https://example.com/items',
      headers: [{ name: 'Cookie', value: 'session=abc%2Fdef' }],
    })

    expect(snippet).toContain('document.cookie = "session=abc%2Fdef; path=/";')
    expect(snippet).toContain('withCredentials: true,')
    expect(snippet).not.toContain('HttpHeaders')
  })

  it('builds multipart data with the selected file and leaves the boundary to the browser', () => {
    const snippet = snippetz().print('angular', 'httpclient', {
      method: 'POST',
      url: 'https://example.com/items',
      headers: [{ name: 'Content-Type', value: 'multipart/form-data; boundary=example' }],
      postData: {
        mimeType: 'multipart/form-data',
        params: [
          { name: 'item', value: 'first' },
          { name: 'item', value: 'second' },
          { name: 'file', fileName: 'example.txt', contentType: 'text/plain' },
        ],
      },
    })

    expect(snippet).toContain(`const files = document.querySelector<HTMLInputElement>('input[type="file"]')?.files;`)
    expect(snippet).toContain(`body.append("item", "first");
    body.append("item", "second");
    body.append("file", new File([files[0]!], "example.txt", { type: "text/plain" }));`)
    expect(snippet).toContain('        body,')
    expect(snippet).not.toContain('boundary=example')
  })
})
