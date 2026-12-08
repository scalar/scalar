import type { Element, Root } from 'hast'
import { toText } from 'hast-util-to-text'

import { type HeadingLinkResolver, resolveHeadingFragment } from '../resolve-heading-fragment'
import { decodeHtml } from './entities'
import { escapeAttr, tokenize } from './html'

/** Read the serialized links and explicit targets after the sanitizer has run. */
export const resolveRenderedHeadingLinks = (html: string, resolve: HeadingLinkResolver): string => {
  const targets = new Set<string>()
  const links: { start: number; end: number; href: string }[] = []

  tokenize(html, {
    trackHref: true,
    onStart: (tag, attrs, _isVoid, hrefRange) => {
      for (const [name, value] of attrs) {
        if (value !== null && (name === 'id' || (tag === 'a' && name === 'name'))) {
          targets.add(decodeHtml(value, true))
        }
      }
      if (!hrefRange) return

      const [start, end] = hrefRange
      const href = decodeHtml(html.slice(start, end), true)
      if (href.startsWith('#')) links.push({ start, end, href })
    },
  })

  let cursor = 0
  const parts: string[] = []
  for (const { start, end, href } of links) {
    const resolved = resolveHeadingFragment(href, targets, resolve)
    if (!resolved) continue

    parts.push(html.slice(cursor, start), escapeAttr(resolved))
    cursor = end
  }
  if (cursor === 0) return html

  parts.push(html.slice(cursor))
  return parts.join('')
}

/** Read a single-line text label with the same whitespace rules as the legacy renderer. */
export const plainTextFromRenderedHtml = (html: string): string => {
  const root: Root = { type: 'root', children: [] }
  const stack: (Root | Element)[] = [root]

  tokenize(html, {
    onStart: (tagName, attrs, isVoid) => {
      const properties =
        tagName === 'td' || tagName === 'th' ? { noWrap: attrs.some(([name]) => name === 'nowrap') } : {}
      const node: Element = { type: 'element', tagName, properties, children: [] }
      // The label excludes entire code blocks, including `<pre>` from raw HTML.
      if (tagName !== 'pre') stack.at(-1)!.children.push(node)
      if (!isVoid) stack.push(node)
    },
    onText: (value) => stack.at(-1)!.children.push({ type: 'text', value: decodeHtml(value) }),
    onEnd: (tagName) => {
      const current = stack.at(-1)!
      if (current.type === 'element' && current.tagName === tagName) stack.pop()
    },
  })

  return toText(root).replace(/\s+/g, ' ').trim()
}
