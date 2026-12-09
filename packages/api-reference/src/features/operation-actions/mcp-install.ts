import { encodeUriText } from '@/features/operation-actions/encode-uri-text'

/** An MCP (Model Context Protocol) server that an editor can be pointed at. */
export type McpServer = {
  /** The name the editor lists the server under. */
  name: string
  /** The URL of the server. */
  url: string
}

/**
 * Base64-encodes text of any script.
 *
 * `btoa` only takes characters up to U+00FF and throws on anything else. A server URL can carry
 * such characters (an internationalized host name, for example), so the text is turned into its
 * UTF-8 bytes first and those are what gets encoded.
 */
const encodeBase64 = (text: string): string => {
  let binary = ''

  for (const byte of new TextEncoder().encode(text)) {
    binary += String.fromCharCode(byte)
  }

  return btoa(binary)
}

/**
 * Builds the links that install an MCP server in an editor.
 *
 * Both are custom protocol links, so they open the editor (when it is installed) rather than a page.
 *
 * @example
 * getMcpInstallLinks({ name: 'Galaxy', url: 'https://mcp.example.com' })
 * // {
 * //   cursor: 'cursor://anysphere.cursor-deeplink/mcp/install?name=Galaxy&config=eyJ1cmwiOiJodHRwczovL21jcC5leGFtcGxlLmNvbSJ9',
 * //   vscode: 'vscode:mcp/install?%7B%22url%22%3A%22https%3A%2F%2Fmcp.example.com%22%2C%22name%22%3A%22Galaxy%22%2C%22type%22%3A%22http%22%7D',
 * // }
 */
export const getMcpInstallLinks = (server: McpServer): { cursor: string; vscode: string } => {
  const { name, url } = server

  // Cursor reads the server from Base64-encoded JSON. Base64 can contain `+`, `/` and `=`, which
  // mean something else inside a query string, so it is percent-encoded on top.
  const cursorConfig = encodeURIComponent(encodeBase64(JSON.stringify({ url })))

  // VS Code takes the whole query string as percent-encoded JSON.
  const vscodeConfig = encodeURIComponent(JSON.stringify({ url, name, type: 'http' }))

  return {
    cursor: `cursor://anysphere.cursor-deeplink/mcp/install?name=${encodeUriText(name)}&config=${cursorConfig}`,
    vscode: `vscode:mcp/install?${vscodeConfig}`,
  }
}
