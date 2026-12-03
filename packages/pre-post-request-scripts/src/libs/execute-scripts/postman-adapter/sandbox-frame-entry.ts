import { startSandboxFrameServer } from './sandbox-frame-server'

/**
 * Entry point loaded by the sandbox iframe page.
 *
 * Keep this module in the iframe bundle so its CSP can allow `postman-sandbox` to evaluate scripts.
 */
startSandboxFrameServer()
