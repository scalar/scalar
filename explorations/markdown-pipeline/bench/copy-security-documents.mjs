import assert from 'node:assert/strict'

import { chromium } from '@playwright/test'
import { marked } from 'marked'

const url = 'https://example.com/a|b'
const literalCode = '<em>sample</em>'
const description = [
  '<p><span id="authored">Intro text</span><img src="/diagram.svg"></p>',
  '',
  '<table><tr><th>Link</th><th>Sample</th></tr>',
  `<tr><td><a href="${url}">${url}</a></td><td><pre>&lt;em&gt;sample&lt;/em&gt;</pre></td></tr></table>`,
].join('\n')

const allowedAnchor = (id) => `<a id="${id}"></a>`

const inspectMarkup = (markdown) => {
  const raw = []
  marked.walkTokens(marked.lexer(markdown), (token) => {
    if (token.type === 'html') raw.push(token.raw.trim())
    assert.notEqual(token.type, 'image', 'The export contains a Markdown image')
  })
  return raw.join('')
}

/** Check the complete exports with an independent Markdown reader and Chromium's HTML parser. */
export const checkCopyDocuments = async (side, checkHtml) => {
  const checks = [
    {
      name: 'OpenAPI',
      render: () =>
        side.createMarkdownFromOpenApi({
          openapi: '3.2.0',
          info: { title: 'Products API', version: '1', description },
          paths: {},
          servers: [{ url: 'https://api.example.com' }],
        }),
      anchors: ['scalar-context-global-servers'],
    },
    {
      name: 'AsyncAPI',
      render: () =>
        side.createMarkdownFromAsyncApi({
          asyncapi: '3.1.0',
          info: { title: 'Product events', version: '1', description, tags: [{ name: 'Archive' }] },
        }),
      anchors: ['scalar-section-tags', 'scalar-section-archive'],
    },
  ]

  assert.equal(inspectMarkup('<mark>control</mark>'), '<mark></mark>')
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: 'block' })
    await context.route('**/*', (route) => route.abort())
    const page = await context.newPage()
    for (const { name, render, anchors } of checks) {
      const markdown = await render()
      assert.equal(inspectMarkup(markdown), anchors.map(allowedAnchor).join(''), `${name} raw HTML`)
      const html = marked.parse(markdown)
      assert.deepEqual(checkHtml(html), [], `${name} HTML policy`)
      await page.setContent(html)
      assert.deepEqual(
        await page.locator('[id], [name]').evaluateAll((nodes) => nodes.map((node) => [node.tagName, node.id])),
        anchors.map((id) => ['A', id]),
        `${name} browser anchors`,
      )
      assert.equal(await page.locator('img, picture').count(), 0, `${name} browser images`)
      assert.equal(await page.locator('td code').textContent(), literalCode, `${name} table code`)
      assert.equal(decodeURI(await page.locator('td a').getAttribute('href')), url, `${name} table link`)
      console.log(`${name} complete export passed in Chromium`)
    }
  } finally {
    await browser.close()
  }
}
