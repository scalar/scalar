import { test } from '@playwright/test'

import { runRequestScriptsCspScenario, runRequestScriptsRunnerScenario } from './helpers/request-scripts-csp-scenario'

test.describe('request-scripts-csp.e2e', () => {
  test.setTimeout(120_000)

  test('pre-request and post-response scripts run under the app content security policy', async ({ page }) => {
    await runRequestScriptsCspScenario(page)
  })

  test('the Collection Runner applies pre-request changes and evaluates post-response assertions', async ({ page }) => {
    await runRequestScriptsRunnerScenario(page)
  })

  test('the Collection Runner reports a sandbox redirect as a failed run', async ({ page }) => {
    await runRequestScriptsRunnerScenario(page, { redirectSandbox: true })
  })
})
