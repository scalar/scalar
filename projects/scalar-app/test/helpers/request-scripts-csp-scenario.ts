import { type Server, createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { type Page, expect } from '@playwright/test'

import { waitForScalarAppShellReady } from './wait-for-scalar-app-shell-ready'

const SCRIPT_TEST_DOCUMENT = 'e2e-request-scripts-csp'
const DOCUMENT_DRAFTS_OVERVIEW = '/@local/default/document/drafts/overview'
const MOCK_SERVER_HOST = '127.0.0.1'

type ScriptMockServer = {
  server: Server
  origin: string
  receivedProbeHeaders: (string | string[] | undefined)[]
}

const startScriptMockServer = async (): Promise<ScriptMockServer> => {
  const receivedProbeHeaders: ScriptMockServer['receivedProbeHeaders'] = []
  const server = createServer((request, response) => {
    response.setHeader('access-control-allow-origin', '*')

    if (request.method === 'OPTIONS') {
      response.writeHead(204, {
        'access-control-allow-methods': 'GET, HEAD, OPTIONS',
        'access-control-allow-headers': '*',
      })
      response.end()
      return
    }

    const requestPath = request.url?.split('?')[0]

    if (request.method === 'GET' && (requestPath === '/' || requestPath === '/scripts')) {
      const scriptProbe = request.headers['x-scalar-script-probe']
      if (requestPath === '/scripts') {
        receivedProbeHeaders.push(scriptProbe)
      }
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ ok: true, scriptProbe }))
      return
    }

    response.writeHead(404, { 'content-type': 'text/plain' })
    response.end('not found')
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, MOCK_SERVER_HOST, () => {
      server.off('error', reject)
      resolve()
    })
  })

  const address = server.address() as AddressInfo | null

  if (!address) {
    throw new Error('Mock server did not bind to a port')
  }

  return {
    server,
    origin: `http://${MOCK_SERVER_HOST}:${address.port}`,
    receivedProbeHeaders,
  }
}

const stopScriptMockServer = async (server: Server): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })
}

const seedScriptDocument = async (page: Page, serverUrl: string, failAssertion = false): Promise<void> => {
  await page.evaluate(
    async ({ documentName, serverUrl, failAssertion }) => {
      const store = window.dumpAppState().store.value

      if (!store) {
        throw new Error('Workspace store is not ready')
      }

      const ok = await store.addDocument({
        name: documentName,
        document: {
          openapi: '3.1.0',
          info: {
            title: 'E2E request scripts CSP',
            version: '1.0.0',
          },
          servers: [{ url: serverUrl }],
          paths: {
            '/scripts': {
              get: {
                summary: 'Run scripts under CSP',
                'x-pre-request': `
                  pm.environment.set("preRequestRan", "yes")
                  pm.request.headers.add({ key: "X-Scalar-Script-Probe", value: "script ran" })
                `,
                'x-post-response': `
                  pm.test("pre-request script ran", () => {
                    pm.expect(pm.environment.get("preRequestRan")).to.eq("yes")
                  })
                  pm.test("post-response script ran", () => {
                    pm.response.to.have.status(200)
                    pm.expect(pm.response.json()).to.deep.equal({ ok: true, scriptProbe: "script ran" })
                  })
                  ${failAssertion ? 'pm.test("intentional Runner failure", () => pm.expect(false).to.eq(true))' : ''}
                `,
                responses: {
                  '200': {
                    description: 'Script execution response',
                  },
                },
              },
            },
          },
        },
      })

      if (!ok) {
        throw new Error('store.addDocument returned false')
      }
    },
    { documentName: SCRIPT_TEST_DOCUMENT, serverUrl, failAssertion },
  )
}

const navigateToDraftsOverview = async (page: Page): Promise<void> => {
  if (page.url().startsWith('file:')) {
    await page.evaluate((path) => {
      window.location.hash = path
    }, DOCUMENT_DRAFTS_OVERVIEW)
    await page.waitForURL(/#\/@local\/default\/document\/drafts\/overview/, { timeout: 60_000 })
    return
  }

  await page.goto(DOCUMENT_DRAFTS_OVERVIEW, { waitUntil: 'load', timeout: 60_000 })
  await expect(page).toHaveURL(/\/document\/drafts\//)
}

export const runSandboxPostMessageSmokeScenario = async (page: Page): Promise<void> => {
  const result = await page.evaluate(async () => {
    const channel = 'scalar-pre-post-request-scripts-sandbox'
    const expectedOrigin = window.location.protocol === 'file:' ? 'null' : window.location.origin
    const executionId = 'sandbox-smoke-test'
    const iframe = document.body.appendChild(document.createElement('iframe'))

    iframe.src = new URL('sandbox.html', document.baseURI).href

    const waitForMessage = <T extends { kind?: string; id?: string }>(kind: string): Promise<T> =>
      new Promise((resolve, reject) => {
        const timeoutId = window.setTimeout(() => {
          window.removeEventListener('message', onMessage)
          reject(new Error(`Sandbox iframe did not send ${kind}`))
        }, 10_000)

        const onMessage = (event: MessageEvent) => {
          const data = event.data as (T & { channel?: string }) | null

          if (
            event.source !== iframe.contentWindow ||
            event.origin !== expectedOrigin ||
            data?.channel !== channel ||
            data.kind !== kind ||
            (data.id !== undefined && data.id !== executionId)
          ) {
            return
          }

          window.clearTimeout(timeoutId)
          window.removeEventListener('message', onMessage)
          resolve(data)
        }

        window.addEventListener('message', onMessage)
      })

    try {
      await waitForMessage('ready')

      iframe.contentWindow?.postMessage(
        {
          channel,
          kind: 'execute',
          id: executionId,
          listen: 'test',
          script: 'pm.test("file origin sandbox executed", () => pm.expect(true).to.eq(true))',
        },
        '*',
      )

      const { results } = await waitForMessage<{
        kind: 'test-results'
        id: string
        results: { title: string; passed: boolean; duration: number; status: 'pending' | 'passed' | 'failed' }[]
      }>('test-results')
      await waitForMessage('done')

      return results
    } finally {
      iframe.remove()
    }
  })

  expect(result).toContainEqual({
    title: 'file origin sandbox executed',
    passed: true,
    duration: expect.any(Number),
    status: 'passed',
  })
}

export const runRequestScriptsCspScenario = async (page: Page): Promise<void> => {
  const mockServer = await startScriptMockServer()

  try {
    const cspErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error' && /content security policy|unsafe-eval|script-src/i.test(message.text())) {
        cspErrors.push(message.text())
      }
    })

    await navigateToDraftsOverview(page)
    await waitForScalarAppShellReady(page)

    const sandbox = await page.request.get('/sandbox/', { maxRedirects: 0 })
    expect(sandbox.status()).toBe(200)
    expect(await sandbox.text()).toContain('<title>Scalar Script Sandbox</title>')

    await seedScriptDocument(page, mockServer.origin)

    // Navigate within the SPA via the router so the in-memory document seeded above survives.
    // A full page reload would race the debounced workspace persistence and sometimes rehydrate
    // without the seeded document, leaving the operation view (and its send button) unrendered.
    await page.evaluate(async (documentName) => {
      const path = `/@local/default/document/${documentName}/path/%252Fscripts/method/get/example/default`
      await window.dumpAppState().router.push(path)
    }, SCRIPT_TEST_DOCUMENT)
    await expect(page).toHaveURL(new RegExp(`/document/${SCRIPT_TEST_DOCUMENT}/.*example/default`))

    const sendButton = page.locator('[data-addressbar-action="send"]:visible').first()
    await sendButton.click()
    await expect(sendButton).not.toBeDisabled({ timeout: 60_000 })

    const main = page.locator('main')
    await expect(main.getByText('pre-request script ran', { exact: true })).toBeVisible({ timeout: 30_000 })
    await expect(main.getByText('post-response script ran', { exact: true })).toBeVisible()
    await expect(main.getByText('2/2', { exact: true })).toBeVisible()
    expect(cspErrors, cspErrors.join('\n')).toEqual([])
  } finally {
    await stopScriptMockServer(mockServer.server)
  }
}

/** Covers the Runner's separate send path and its treatment of sandbox startup failures. */
export const runRequestScriptsRunnerScenario = async (
  page: Page,
  { redirectSandbox = false }: { redirectSandbox?: boolean } = {},
): Promise<void> => {
  const mockServer = await startScriptMockServer()

  try {
    if (redirectSandbox) {
      // Reproduce the URL mismatch while Vite serves the real sandbox at the redirected URL.
      await page.route('**/sandbox/', (route) =>
        route.fulfill({ status: 308, headers: { location: '/sandbox/?redirected=1' } }),
      )
    }

    await navigateToDraftsOverview(page)
    await waitForScalarAppShellReady(page)
    await seedScriptDocument(page, mockServer.origin, true)
    await page.evaluate(async (documentName) => {
      const router = window.dumpAppState().router
      const collection = `/@local/default/document/${documentName}`
      await router.push(`${collection}/overview`)
    }, SCRIPT_TEST_DOCUMENT)
    await expect(page).toHaveURL(new RegExp(`/document/${SCRIPT_TEST_DOCUMENT}/overview`))
    await page.evaluate(async (documentName) => {
      await window.dumpAppState().router.push(`/@local/default/document/${documentName}/runner`)
    }, SCRIPT_TEST_DOCUMENT)

    await page.getByRole('button', { name: /default/i, pressed: false }).click()
    await page.getByRole('button', { name: 'Run sequence' }).click()
    await expect(page.getByText('Run failed', { exact: true })).toBeVisible()

    const results = page.getByRole('list', { name: 'Run results' })
    await expect(results.getByText('200', { exact: true })).toBeVisible()
    expect(mockServer.receivedProbeHeaders).toStrictEqual([redirectSandbox ? undefined : 'script ran'])
    if (redirectSandbox) {
      await expect(results.getByText('Pre-request script sandbox', { exact: true })).toBeVisible()
      await expect(results.getByText('Post-response script sandbox', { exact: true })).toBeVisible()
    } else {
      await expect(results.getByText('intentional Runner failure', { exact: true })).toBeVisible()
      await expect(results.getByText('post-response script ran', { exact: true })).toHaveCount(0)
    }
  } finally {
    await stopScriptMockServer(mockServer.server)
  }
}
