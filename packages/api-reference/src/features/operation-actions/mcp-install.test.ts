import { describe, expect, it } from 'vitest'

import { type McpServer, getMcpInstallLinks } from './mcp-install'

/** Reads the name and the configuration back out of a Cursor install link, the way Cursor does. */
const readCursorLink = (link: string): { name: string | null; config: unknown } => {
  const url = new URL(link)
  const bytes = Uint8Array.from(atob(url.searchParams.get('config') ?? ''), (character) => character.charCodeAt(0))

  return {
    name: url.searchParams.get('name'),
    config: JSON.parse(new TextDecoder().decode(bytes)),
  }
}

/** Reads the configuration back out of a VS Code install link, the way VS Code does. */
const readVscodeLink = (link: string): unknown => JSON.parse(decodeURIComponent(link.slice(link.indexOf('?') + 1)))

describe('mcp-install', () => {
  describe('getMcpInstallLinks', () => {
    it('builds a Cursor link that decodes back to the server', () => {
      const { cursor } = getMcpInstallLinks({ name: 'Galaxy', url: 'https://mcp.scalar.com/galaxy' })

      expect(cursor.startsWith('cursor://anysphere.cursor-deeplink/mcp/install?')).toBe(true)
      expect(readCursorLink(cursor)).toStrictEqual({
        name: 'Galaxy',
        config: { url: 'https://mcp.scalar.com/galaxy' },
      })
    })

    it('builds a VS Code link that decodes back to the server', () => {
      const { vscode } = getMcpInstallLinks({ name: 'Galaxy', url: 'https://mcp.scalar.com/galaxy' })

      expect(vscode.startsWith('vscode:mcp/install?')).toBe(true)
      expect(readVscodeLink(vscode)).toStrictEqual({
        url: 'https://mcp.scalar.com/galaxy',
        name: 'Galaxy',
        type: 'http',
      })
    })

    it('keeps a name with spaces and characters outside ASCII', () => {
      const server: McpServer = { name: 'Galaxie Übersicht & 銀河 API', url: 'https://mcp.scalar.com/galaxy' }
      const { cursor, vscode } = getMcpInstallLinks(server)

      expect(readCursorLink(cursor).name).toBe(server.name)
      expect(readVscodeLink(vscode)).toMatchObject({ name: server.name })
      // Raw spaces and ampersands would cut the link short.
      expect(cursor).not.toMatch(/[\s]/)
      expect(vscode).not.toMatch(/[\s&]/)
    })

    it('does not throw for a URL with characters outside Latin-1, and decodes it back', () => {
      const server: McpServer = { name: 'Galaxy', url: 'https://mcp.例え.jp/銀河?q=é&emoji=🪐' }

      expect(() => getMcpInstallLinks(server)).not.toThrow()

      const { cursor, vscode } = getMcpInstallLinks(server)

      expect(readCursorLink(cursor).config).toStrictEqual({ url: server.url })
      expect(readVscodeLink(vscode)).toMatchObject({ url: server.url })
    })

    it('builds both links for a name with half of a surrogate pair', () => {
      // JSON can spell half a pair, so the title of a document can carry one into the name
      const server: McpServer = { name: 'Galaxy \ud83d', url: 'https://mcp.scalar.com/galaxy' }

      expect(() => getMcpInstallLinks(server)).not.toThrow()

      const { cursor, vscode } = getMcpInstallLinks(server)

      expect(readCursorLink(cursor)).toStrictEqual({ name: 'Galaxy \ufffd', config: { url: server.url } })
      expect(readVscodeLink(vscode)).toMatchObject({ url: server.url })
    })

    it('percent-encodes the Base64 characters that mean something else in a query string', () => {
      const { cursor } = getMcpInstallLinks({ name: 'Galaxy', url: 'https://mcp.scalar.com/?>>>???' })
      const rawConfig = cursor.slice(cursor.indexOf('config=') + 'config='.length)

      // The JSON of this URL encodes to Base64 with a `+`, a `/` and padding, or the test would prove nothing.
      expect(decodeURIComponent(rawConfig)).toMatch(/\+.*\/.*==$/)
      expect(rawConfig).not.toMatch(/[+/=]/)
      expect(readCursorLink(cursor).config).toStrictEqual({ url: 'https://mcp.scalar.com/?>>>???' })
    })
  })
})
