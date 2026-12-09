// @vitest-environment node
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import {
  OpenAPIDocumentSchema,
  type OpenApiDocument,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { renderToString } from '@vue/server-renderer'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'

import OpenInButton from './OpenInButton.vue'

/**
 * These tests run without a DOM, like a server does. The tests beside them render to a string as
 * well, but under jsdom, where a stray `window` or `document` would go unnoticed.
 */

type Props = InstanceType<typeof OpenInButton>['$props']

const createDocument = (sourceUrl?: string): OpenApiDocument =>
  coerceValue(OpenAPIDocumentSchema, {
    openapi: '3.1.1',
    info: { title: 'Scalar Galaxy', version: '1.0.0' },
    paths: {},
    ...(sourceUrl ? { 'x-scalar-original-source-url': sourceUrl } : {}),
  })

const render = (props: Partial<Props>): Promise<string> =>
  renderToString(
    createSSRApp({
      render: () => h(OpenInButton, { document: createDocument(), method: 'get', path: '/planets', ...props }),
    }),
  )

describe('OpenInButton.server', () => {
  it('has no DOM to lean on', () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')
  })

  it('renders the closed button for an absolute public source', async () => {
    const html = await render({ document: createDocument('https://cdn.scalar.com/galaxy/openapi.json') })

    expect(html).toContain('<button')
    expect(html).toContain('aria-haspopup="menu"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('Open in')
    // The menu is not part of the page until the button is used
    expect(html).not.toContain('role="menu"')
    expect(html).not.toContain('chatgpt.com')
  })

  it('renders the closed button for an MCP server', async () => {
    const html = await render({ mcp: { name: 'Galaxy MCP', url: 'https://mcp.scalar.com/galaxy' } })

    expect(html).toContain('<button')
    expect(html).not.toContain('cursor://')
  })

  it.each([
    ['a relative source, whose page the server does not know', '/openapi.json'],
    ['a source on localhost', 'http://localhost:3000/openapi.json'],
    ['a source on a private network', 'http://192.168.1.20/openapi.json'],
    ['a document without a source', undefined],
  ])('renders nothing for %s', async (_case, sourceUrl) => {
    expect(await render({ document: createDocument(sourceUrl) })).not.toContain('<button')
  })
})
