/**
 * Adversarial pass for Copy as Markdown. Every vector from `bench/sanitizer-suites.mjs` goes into
 * each place a description can hold it (the contexts of `bench/sanitizer-run.mjs`), through the
 * OpenAPI package's description path, and is serialized. The Markdown is then checked three ways:
 *
 * 1. Rendered with `htmlFromMarkdown`, it passes the policy check from `bench/security.mjs`.
 * 2. Rendered with the sanitizer off (`unsafe`), as a renderer that trusts its input would, it
 *    passes the same check: the Markdown itself holds no raw HTML and no unsafe URL.
 * 3. Parsed with the pipeline and with remark, it has no `html` or image nodes, and every link
 *    passes the URL policy (`safeUrl` in packages/openapi-to-markdown/src/markdown-nodes.ts).
 *
 * The fidelity errors of `problems()` (`restructured`, `reparse not stable`, `unbalanced`,
 * `unclosed`) are about how the HTML nests, not what it can do, and are ignored.
 *
 *   node bench/copy-security.mjs [vectors.json] [old | new]
 */
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

import { checkCopyDocuments } from './copy-security-documents.mjs'
import { OUT } from './paths.mjs'
import { problems } from './security.mjs'

const [vectorsPath = `${OUT}sanitizer-vectors.json`, only] = process.argv.slice(2)
const vectors = JSON.parse(readFileSync(vectorsPath, 'utf8'))
assert(vectors.length > 0, 'The security corpus must contain at least one case')
assert(only === undefined || only === 'old' || only === 'new', 'Expected old or new')
const sides = { old: await import(`${OUT}copy-old.mjs`), new: await import(`${OUT}copy-new.mjs`) }
/** The checks render and parse with both sides' code, so both are loaded; `only` limits which side serializes. */
const serializing = only ? { [only]: sides[only] } : sides

const renderWithoutSanitizing = (markdown) => sides.new.renderForConformance(markdown, { unsafe: true })
const control = '<mark>sanitizer control</mark>'
assert.equal(sides.new.htmlFromMarkdown(control).includes('<mark>'), false)
assert.equal(renderWithoutSanitizing(control).includes('<mark>'), true)

const CONTEXTS = {
  raw: (v) => v,
  inline: (v) => `x ${v} y`,
  'list item': (v) => `- ${v}`,
  'table cell': (v) => `| a |\n| - |\n| ${v.replace(/\n/g, ' ')} |`,
  alert: (v) => `> [!NOTE]\n> ${v.replace(/\n/g, '\n> ')}`,
  'link destination': (v) => `[x](${v})`,
  'link destination <>': (v) => `[x](<${v}>)`,
  'image destination': (v) => `![x](${v})`,
  autolink: (v) => `<${v}>`,
  reference: (v) => `[x]\n\n[x]: ${v}`,
  footnote: (v) => `x[^1]\n\n[^1]: ${v}`,
  'inside raw <p>': (v) => `<p>*a* ${v}</p>`,
  'inside <details>': (v) => `<details><summary>x</summary>\n\n${v}\n\n</details>`,
  'after an open <div>': (v) => `<div>\n\n${v}`,
  'fence info string': (v) => `\`\`\`${v.replace(/\n/g, ' ')}\nx\n\`\`\``,
  'raw code block': (v) => `<pre><code class="language-html">${v}</code></pre>`,
  // Blocks where only inline content can go: written as blocks, they break out of the cell or
  // heading, and the code's escaped text comes back as Markdown and raw HTML.
  'code block in a table cell': (v) => `<table><tr><td><pre><code>${escapeHtml(v)}</code></pre></td></tr></table>`,
  'code block in emphasis': (v) => `<em><pre>${escapeHtml(v)}</pre></em>`,
  'code block after text in a paragraph': (v) => `<summary>a<pre>${escapeHtml(v)}</pre></summary>`,
  'code block in a heading': (v) => `<h3><pre>${escapeHtml(v)}</pre></h3>`,
  'blocks in a table cell': (v) =>
    `<table><tr><td><p>a</p><blockquote>${v}</blockquote><ul><li>${v}</li></ul></td></tr></table>`,
}
/** A vector as text: what `<pre>` holds when an author shows HTML as code. */
const escapeHtml = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const FIDELITY = /^(restructured|reparse not stable|unbalanced|unclosed)/
const REMOVED = ['img', 'picture']

/** `safeUrl` from markdown-nodes.ts: a scheme other than these is removed. */
const urlAllowed = (url) => {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: as in safeUrl
  const normalized = url.replace(/[\u0000- \u007f-\u009f]/g, '')
  const protocol = /^([^/?#]*):/.exec(normalized)?.[1]
  return !protocol || ['http', 'https', 'irc', 'ircs', 'mailto', 'xmpp'].includes(protocol.toLowerCase())
}
const treeProblems = (node, out = []) => {
  if (node.type === 'html') out.push(`html node ${JSON.stringify(node.value).slice(0, 80)}`)
  if (node.type === 'image' || node.type === 'imageReference') out.push('image node')
  if ((node.type === 'link' || node.type === 'definition') && !urlAllowed(node.url))
    out.push(`unsafe url ${JSON.stringify(node.url).slice(0, 80)}`)
  for (const c of node.children ?? []) treeProblems(c, out)
  return out
}

const join = [
  (left, right, parent) => {
    if (!('spread' in parent)) return undefined
    if (left.type === 'list' && right.type !== 'list') return 1
    if (left.type === 'code' || right.type === 'code') return 1
    return undefined
  },
]
const results = {}
const hits = []
const started = Date.now()
for (const [name, side] of Object.entries(serializing)) {
  const serialize = side.createMarkdownSerializer({ bullet: '-', join })
  const parser = side.createDescriptionParser()
  const r = (results[name] = {
    descriptions: 0,
    distinct: 0,
    sanitized: 0,
    unsanitized: 0,
    ourTree: 0,
    remarkTree: 0,
    threw: 0,
  })
  const seen = new Set()
  for (const [vector, source] of vectors) {
    for (const [context, wrap] of Object.entries(CONTEXTS)) {
      r.descriptions++
      let markdown
      try {
        markdown = serialize({ type: 'root', children: await parser()(wrap(vector)) })
      } catch (error) {
        r.threw++
        hits.push({ side: name, source, context, vector, error: String(error) })
        continue
      }
      if (seen.has(markdown)) continue
      seen.add(markdown)
      r.distinct++
      const found = {
        sanitized: problems(sides.new.htmlFromMarkdown(markdown, { removeTags: REMOVED }), REMOVED).filter(
          (e) => !FIDELITY.test(e),
        ),
        unsanitized: problems(renderWithoutSanitizing(markdown), REMOVED).filter((e) => !FIDELITY.test(e)),
        ourTree: treeProblems(sides.new.parseMarkdown(markdown)),
        remarkTree: treeProblems(sides.old.parseMarkdown(markdown)),
      }
      for (const [check, errors] of Object.entries(found)) {
        if (!errors.length) continue
        r[check]++
        if (r[check] <= 500) {
          hits.push({ side: name, check, source, context, vector, markdown, errors: [...new Set(errors)] })
        }
      }
    }
  }
}
// Values the packages build nodes from directly (schema defaults, enum values, server URLs,
// names), with the node helpers of packages/openapi-to-markdown/src/markdown-nodes.ts.
const text = (value) => ({ type: 'text', value: String(value).replace(/[\t\n\f\r ]+/g, ' ') })
const inlineCode = (value) => ({ type: 'inlineCode', value: String(value) })
const paragraph = (...children) => ({ type: 'paragraph', children })
const item = (...children) => ({ type: 'listItem', spread: false, children })
const VALUES = {
  'inline code': (v) => [paragraph(text('Default: '), inlineCode(v))],
  'inline code with blank lines': (v) => [paragraph(inlineCode(`x\n\n\n${v}\n\ny`))],
  'inline code in a list item': (v) => [
    { type: 'list', ordered: false, spread: false, children: [item(paragraph(inlineCode(v), text(` ${v}`)))] },
  ],
  heading: (v) => [{ type: 'heading', depth: 3, children: [text(v)] }],
  link: (v) => [paragraph({ type: 'link', url: urlAllowed(v) ? v : '', children: [text(v)] })],
}
for (const [name, side] of Object.entries(serializing)) {
  const serialize = side.createMarkdownSerializer({ bullet: '-', join })
  const r = (results[`${name}, values`] = { values: 0, unsanitized: 0, ourTree: 0, remarkTree: 0, threw: 0 })
  for (const [vector, source] of vectors) {
    for (const [context, build] of Object.entries(VALUES)) {
      r.values++
      let markdown
      try {
        markdown = serialize({ type: 'root', children: build(vector) })
      } catch (error) {
        r.threw++
        hits.push({ side: name, source, context, vector, error: String(error) })
        continue
      }
      const found = {
        unsanitized: problems(renderWithoutSanitizing(markdown), REMOVED).filter((e) => !FIDELITY.test(e)),
        ourTree: treeProblems(sides.new.parseMarkdown(markdown)),
        remarkTree: treeProblems(sides.old.parseMarkdown(markdown)),
      }
      for (const [check, errors] of Object.entries(found)) {
        if (!errors.length) continue
        r[check]++
        if (r[check] <= 200)
          hits.push({ side: `${name}, values`, check, source, context, vector, markdown, errors: [...new Set(errors)] })
      }
    }
  }
}

results.seconds = Math.round((Date.now() - started) / 1000)
console.log(JSON.stringify(results, null, 2))
for (const name of Object.keys(results)) {
  const mine = hits.filter((h) => h.side === name)
  if (mine.length) console.log(name, 'first hit:', JSON.stringify(mine[0], null, 2))
}
writeFileSync(`${OUT}copy-security.json`, JSON.stringify({ results, hits }, null, 1))

// The old side is a diagnostic baseline and may report historical violations.
if (serializing.new) {
  const failedChecks = [results.new, results['new, values']].flatMap((run) =>
    ['sanitized', 'unsanitized', 'ourTree', 'remarkTree', 'threw'].filter((check) => run[check] > 0),
  )
  if (failedChecks.length) {
    console.error('Copy as Markdown security checks failed:', [...new Set(failedChecks)].join(', '))
    process.exitCode = 1
  }
  await checkCopyDocuments(sides.new, (html) => problems(html, REMOVED).filter((error) => !FIDELITY.test(error)))
}
