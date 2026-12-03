// @vitest-environment jsdom
import { isObject } from '@scalar/helpers/object/is-object'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createConsoleContext } from '../context/console'
import type { TestResult } from '../execute-post-response-script'
import { sandboxFrameUrl, toPostmanResponse } from './sandbox-adapter'
import { SANDBOX_CHANNEL, type SandboxOutboundMessage } from './sandbox-protocol'

describe('sandbox-adapter', () => {
  it('serializes a Response into a Postman response definition with header objects', async () => {
    const response = new Response('{"ok":true}', {
      status: 201,
      statusText: 'Created',
      headers: {
        'content-type': 'application/json',
        'x-request-id': 'req-123',
      },
    })

    const result = await toPostmanResponse(response)

    expect(result.code).toBe(201)
    expect(result.status).toBe('Created')
    expect(result.header).toEqual(
      expect.arrayContaining([
        { key: 'content-type', value: 'application/json' },
        { key: 'x-request-id', value: 'req-123' },
      ]),
    )
    expect(result.stream).toEqual({ type: 'Buffer', data: Array.from(new TextEncoder().encode('{"ok":true}')) })
  })

  it('exposes the headers the API sent instead of the ones the proxy replaced', async () => {
    const response = new Response('{}', {
      headers: {
        'content-security-policy': "default-src 'none'; sandbox",
        'content-type': 'application/json',
        'x-content-type-options': 'nosniff',
        'x-scalar-modified-headers': 'Content-Security-Policy, X-Content-Type-Options',
        'x-scalar-original-content-security-policy': "default-src 'self'",
      },
    })

    const result = await toPostmanResponse(response)

    expect(result.header).toStrictEqual([
      { key: 'content-security-policy', value: "default-src 'self'" },
      { key: 'content-type', value: 'application/json' },
    ])
  })

  it('leaves response timing absent when it is unavailable', async () => {
    const result = await toPostmanResponse(new Response('{}'))
    expect(result).not.toHaveProperty('responseTime')
  })

  it.each([
    'text/event-stream; charset=utf-8',
    'application/jsonl',
    'application/x-ndjson',
    'application/json-lines',
    'application/json-seq',
    'application/vnd.example+json-seq',
    'multipart/mixed; boundary=example',
    'multipart/x-mixed-replace; boundary=example',
    'Application/JSONL; charset=utf-8',
  ])('serializes %s metadata without waiting for the stream to close', async (contentType) => {
    const response = new Response(new ReadableStream(), {
      status: 200,
      statusText: 'OK',
      headers: { 'content-type': contentType },
    })

    expect(await toPostmanResponse(response)).toStrictEqual({
      code: 200,
      status: 'OK',
      header: [{ key: 'content-type', value: contentType }],
      stream: { type: 'Buffer', data: [] },
    })
    expect(response.bodyUsed).toBe(false)
    await response.body?.cancel()
  })

  it('falls back to the numeric status when statusText is empty', async () => {
    const result = await toPostmanResponse(new Response(null, { status: 204 }))
    expect(result.status).toBe('204')
  })

  it('rejects when the response body cannot be read', async () => {
    const response = new Response('payload', { status: 200 })
    response.arrayBuffer = () => Promise.reject(new Error('Body already used'))

    await expect(toPostmanResponse(response)).rejects.toThrow('Body already used')
  })

  it('preserves binary payloads byte-for-byte', async () => {
    // PDF magic bytes (0x25 0x50 0x44 0x46 … “%PDF”) followed by a byte sequence that is not
    // valid UTF-8 (0xC0 is never a valid lead byte). Round-tripping through `response.text()` +
    // `TextEncoder` would replace 0xC0 with the U+FFFD replacement character and corrupt the
    // signature; `arrayBuffer()` must keep every byte intact.
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0xc0, 0x80, 0xff, 0x00])
    const response = new Response(bytes, { status: 200 })

    const result = await toPostmanResponse(response)

    expect(result.stream).toEqual({ type: 'Buffer', data: Array.from(bytes) })
  })
})

describe('sandboxFrameUrl', () => {
  // `isElectron()` checks for `window.electron` (preload-injected). Tests drive that flag plus
  // `window.location`/`<base href>` to simulate each environment.
  const originalLocationDescriptor = Object.getOwnPropertyDescriptor(window, 'location')

  const stubLocation = (href: string) => {
    const url = new URL(href)
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...window.location,
        href: url.href,
        origin: url.origin,
        protocol: url.protocol,
        host: url.host,
        hostname: url.hostname,
        pathname: url.pathname,
        search: url.search,
        hash: url.hash,
      },
    })
    // jsdom mirrors `document.baseURI` from `<base href>`, so update one to match.
    let base = document.querySelector('base')
    if (!base) {
      base = document.createElement('base')
      document.head.appendChild(base)
    }
    base.href = href
  }

  const setElectron = (present: boolean) => {
    if (present) {
      ;(window as unknown as { electron?: boolean }).electron = true
    } else {
      delete (window as unknown as { electron?: boolean }).electron
    }
  }

  afterEach(() => {
    if (originalLocationDescriptor) {
      Object.defineProperty(window, 'location', originalLocationDescriptor)
    }
    document.querySelector('base')?.remove()
    setElectron(false)
  })

  it('anchors to the origin root on the web so SPA route segments do not break resolution', () => {
    // Relative URLs would land under the active SPA route and hit the history fallback.
    setElectron(false)
    stubLocation('https://client.scalar.com/@team/workspace/get-started')

    expect(sandboxFrameUrl()).toBe('https://client.scalar.com/sandbox.html')
  })

  it('keeps the origin-root anchor on the web at the application root', () => {
    setElectron(false)
    stubLocation('https://client.scalar.com/')

    expect(sandboxFrameUrl()).toBe('https://client.scalar.com/sandbox.html')
  })

  it('uses the configured web path on the current origin', async () => {
    setElectron(false)
    stubLocation('https://client.scalar.com/@team/workspace/get-started')
    vi.resetModules()
    const { sandboxFrameUrl, setWebSandboxPath } = await import('./sandbox-adapter')
    setWebSandboxPath('/sandbox/')

    expect(sandboxFrameUrl()).toBe('https://client.scalar.com/sandbox/')
  })

  it('resolves a sibling in packaged Electron (`file://`)', () => {
    // The document path is literal on disk; the `file://` origin alone would drop the directory.
    setElectron(true)
    stubLocation('file:///Applications/Scalar.app/Contents/Resources/renderer/index.html')

    expect(sandboxFrameUrl()).toBe('file:///Applications/Scalar.app/Contents/Resources/renderer/sandbox.html')
  })

  it('resolves a sibling in Electron dev mode where the renderer is served over http(s)', () => {
    // Dev-mode Electron looks like a web URL; only `window.electron` distinguishes it.
    setElectron(true)
    stubLocation('http://localhost:5066/')

    expect(sandboxFrameUrl()).toBe('http://localhost:5066/sandbox.html')
  })
})

describe('executeInPostmanSandbox', () => {
  const getSandboxFrame = (): { iframe: HTMLIFrameElement; frame: Window } => {
    const iframe = document.querySelector('iframe')
    const frame = iframe?.contentWindow
    if (!frame) {
      throw new Error('Expected the script sandbox iframe')
    }
    return { iframe, frame }
  }

  const sendFromSandbox = (frame: Window, data: SandboxOutboundMessage): void => {
    window.dispatchEvent(new MessageEvent('message', { origin: window.location.origin, source: frame, data }))
  }

  const waitForExecutionId = (frame: Window): Promise<string> => {
    const postMessage = vi.spyOn(frame, 'postMessage')
    sendFromSandbox(frame, { channel: SANDBOX_CHANNEL, kind: 'ready' })
    return vi.waitFor(() => {
      const request: unknown = postMessage.mock.calls[0]?.[0]
      if (!isObject(request) || request.kind !== 'execute' || typeof request.id !== 'string') {
        throw new Error('Expected the sandbox execution request')
      }
      return request.id
    })
  }

  const executeScript = async (
    type: 'pre-request' | 'post-response',
    onTestResultsUpdate: (results: TestResult[]) => void,
    scriptConsole = createConsoleContext(),
  ): Promise<{ execution: ReturnType<typeof import('./sandbox-adapter').executeInPostmanSandbox> }> => {
    const { executeInPostmanSandbox } = await import('./sandbox-adapter')
    return {
      execution: executeInPostmanSandbox({
        script: 'pm.test("probe", () => {})',
        type,
        context: { scriptConsole },
        onTestResultsUpdate,
      }),
    }
  }

  beforeEach(() => {
    // Each test owns a fresh iframe cache, just as a new browser session would.
    vi.resetModules()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.querySelectorAll('iframe').forEach((frame) => frame.remove())
  })

  it('rejects a ready sandbox at an unexpected URL and reports the failure', async () => {
    const reportResults = vi.fn()
    const { execution } = await executeScript('post-response', reportResults)

    const { iframe, frame } = getSandboxFrame()
    // jsdom does not follow iframe redirects. Set the final URL and let the iframe report ready.
    frame.history.replaceState(null, '', '/sandbox/index.html')
    const postMessage = vi.spyOn(frame, 'postMessage')
    sendFromSandbox(frame, { channel: SANDBOX_CHANNEL, kind: 'ready' })

    await execution

    expect(postMessage).not.toHaveBeenCalled()
    expect(iframe.isConnected).toBe(false)
    expect(reportResults).toHaveBeenCalledExactlyOnceWith([
      {
        title: 'Post-response script sandbox',
        passed: false,
        duration: expect.any(Number),
        error: 'Sandbox iframe navigated before script execution',
        status: 'failed',
      },
    ])
  })

  it('reports a sandbox initialization error received after readiness', async () => {
    const reportResults = vi.fn()
    const { execution } = await executeScript('post-response', reportResults)
    const { frame } = getSandboxFrame()
    const id = await waitForExecutionId(frame)

    sendFromSandbox(frame, { channel: SANDBOX_CHANNEL, kind: 'done', id, error: 'Could not create the script context' })
    await execution

    expect(reportResults).toHaveBeenCalledExactlyOnceWith([
      {
        title: 'Post-response script sandbox',
        passed: false,
        duration: expect.any(Number),
        error: 'Could not create the script context',
        status: 'failed',
      },
    ])
  })

  it('settles execution when the terminal result callback throws', async () => {
    const callbackError = new Error('Result callback failed')
    const reportError = vi.fn()
    const reportResults = (): never => {
      throw callbackError
    }
    const { execution } = await executeScript('post-response', reportResults, {
      ...createConsoleContext(),
      error: reportError,
    })
    const { frame } = getSandboxFrame()
    const id = await waitForExecutionId(frame)

    sendFromSandbox(frame, { channel: SANDBOX_CHANNEL, kind: 'done', id, error: 'Could not create the script context' })
    await expect(execution).resolves.toBeUndefined()

    expect(reportError).toHaveBeenCalledExactlyOnceWith('Failed to report the script sandbox error', callbackError)
  })

  it('settles a delivery failure once even when the result callback throws', async () => {
    vi.useFakeTimers()
    const callbackError = new Error('Result callback failed')
    const reportError = vi.fn()
    const reportResults = vi.fn(() => {
      throw callbackError
    })
    const { execution } = await executeScript('pre-request', reportResults, {
      ...createConsoleContext(),
      error: reportError,
    })
    const { frame } = getSandboxFrame()
    // jsdom does not clone messages, so simulate the browser's synchronous delivery exception.
    vi.spyOn(frame, 'postMessage').mockImplementationOnce(() => {
      throw new DOMException('Could not clone sandbox request', 'DataCloneError')
    })
    sendFromSandbox(frame, { channel: SANDBOX_CHANNEL, kind: 'ready' })

    await expect(execution).resolves.toBeUndefined()
    await vi.advanceTimersByTimeAsync(300_000)

    expect(reportResults).toHaveBeenCalledExactlyOnceWith([
      {
        title: 'Pre-request script sandbox',
        passed: false,
        duration: expect.any(Number),
        error: 'Could not clone sandbox request',
        status: 'failed',
      },
    ])
    expect(reportError).toHaveBeenCalledExactlyOnceWith('Failed to report the script sandbox error', callbackError)
  })

  it('keeps assertions that arrived before an execution timeout', async () => {
    vi.useFakeTimers()
    const reportResults = vi.fn()
    const { execution } = await executeScript('pre-request', reportResults)
    const { frame } = getSandboxFrame()
    const id = await waitForExecutionId(frame)
    const passed = { title: 'probe', passed: true, duration: 0, status: 'passed' } satisfies TestResult
    sendFromSandbox(frame, { channel: SANDBOX_CHANNEL, kind: 'test-results', id, results: [passed] })

    await vi.advanceTimersByTimeAsync(300_000)
    await execution

    expect(reportResults).toHaveBeenCalledTimes(2)
    expect(reportResults).toHaveBeenNthCalledWith(1, [passed])
    expect(reportResults).toHaveBeenNthCalledWith(2, [
      passed,
      {
        title: 'Pre-request script sandbox',
        passed: false,
        duration: expect.any(Number),
        error: 'Script execution timed out after 300000ms',
        status: 'failed',
      },
    ])
  })

  it('reports the readiness timeout and executes the next script in a fresh iframe', async () => {
    vi.useFakeTimers()

    // With no readiness message, the first execution must time out and discard its frame.
    const reportResults = vi.fn()
    const { execution } = await executeScript('pre-request', reportResults)
    const { iframe: firstIframe } = getSandboxFrame()

    await vi.advanceTimersByTimeAsync(30_000)
    await expect(execution).resolves.toBeUndefined()
    expect(firstIframe.isConnected).toBe(false)
    expect(reportResults).toHaveBeenCalledExactlyOnceWith([
      {
        title: 'Pre-request script sandbox',
        passed: false,
        duration: expect.any(Number),
        error: 'Sandbox iframe did not report readiness within 30000ms',
        status: 'failed',
      },
    ])

    const reportRetryResults = vi.fn()
    const { execution: retry } = await executeScript('pre-request', reportRetryResults)
    const { iframe, frame } = getSandboxFrame()
    expect(iframe).not.toBe(firstIframe)

    const id = await waitForExecutionId(frame)
    sendFromSandbox(frame, { channel: SANDBOX_CHANNEL, kind: 'done', id })
    await expect(retry).resolves.toBeUndefined()
    expect(reportRetryResults).not.toHaveBeenCalled()
  })
})
