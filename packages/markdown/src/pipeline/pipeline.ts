/**
 * Purpose-built Markdown to HTML pipeline: CommonMark and GFM block and inline
 * parsers, ported from commonmark.js, and an allowlist writer that re-serializes
 * every tag. It replaces unified/remark/rehype (and parse5) for rendering, with
 * the same API the unified renderer had.
 */
import type { HeadingLinkResolver } from '../resolve-heading-fragment'
import { type Block, BlockParser, type NodeData, type Root } from './blocks'
import { DEFAULT_TAGS, type Highlighter, escapeText } from './html'
import type { Inline } from './inline'
import { render } from './render'
import { plainTextFromRenderedHtml, resolveRenderedHeadingLinks } from './rendered-html'
import { trimEnd, trimStart } from './text'

/**
 * Any node of the tree. The tree is shaped like mdast, so `transform` callbacks
 * written for mdast keep working: set `data.hProperties.id` on a heading to give
 * it an id.
 */
export type Node = { type: string; children?: Node[]; data?: NodeData }
export type Heading = Extract<Block, { type: 'heading' }>

export type HtmlFromMarkdownOptions = {
  removeTags?: string[]
  allowTags?: string[]
  transform?: (node: Node) => Node
  transformType?: string
  resolveHeadingLink?: HeadingLinkResolver
  /** Mark authored HTML anchors so the host can distinguish them from its navigation targets. */
  markAuthoredAnchors?: boolean
  highlight?: Highlighter
  /** Extra class for highlighted `<code>` elements. */
  codeClassName?: string
  /** Skips the sanitizer and the external link rules. Only for running the CommonMark spec. */
  unsafe?: boolean
}

export const isHeading = (node: Node): node is Heading =>
  node.type === 'heading' && 'depth' in node && 'children' in node

const parse = (markdown: string): Root => new BlockParser().parse(markdown)

/** Visits nodes of `type`, not descending into a match, like `unist-util-visit` with `SKIP`. */
const visit = (node: Node, type: string, fn: (node: Node) => void): void => {
  if (node.type === type) return fn(node)
  const children = (node as { children?: Node[] }).children
  if (children) for (const child of children) visit(child, type, fn)
}

const tagCache = new Map<string, Set<string>>()
const defaultTags = new Set(DEFAULT_TAGS)

/** Same fast path as today: a single plain line needs no parsing at all. */
const PLAIN_PARAGRAPH =
  // biome-ignore lint/suspicious/noControlCharactersInRegex: Control characters are intentionally matched to validate or sanitize input.
  /^(?![-+=]|\d{1,9}[.)](?:\s|$))(?!.*(?: {2}|:\/|www\.|mailto:|xmpp:))[^\s\\`*_\[\]<>&#~|@\x00-\x1f\x7f\u00a0\u1680\u2000-\u200b\u2028\u2029\u202f\u205f\u3000\ufeff](?:[^\\`*_\[\]<>&#~|@\t\n\v\f\r\x00-\x1f\x7f\u00a0\u1680\u2000-\u200b\u2028\u2029\u202f\u205f\u3000\ufeff]*[^\s\\`*_\[\]<>&#~|@\x00-\x1f\x7f\u00a0\u1680\u2000-\u200b\u2028\u2029\u202f\u205f\u3000\ufeff])?$/i

export const htmlFromMarkdown = (markdown: string, options?: HtmlFromMarkdownOptions): string => {
  const removeTags = options?.removeTags ?? []
  const allowTags = options?.allowTags ?? []
  if (!options?.transform && !removeTags.includes('p') && PLAIN_PARAGRAPH.test(markdown)) {
    // The check keeps out `&`, `<` and `>` already. Escaping as well means the output stays
    // safe even if someone relaxes the check later.
    return `<p>${escapeText(markdown)}</p>`
  }

  const key = `${removeTags.join(',')}|${allowTags.join(',')}`
  let tags = tagCache.get(key)
  if (!tags) {
    tags = new Set([...DEFAULT_TAGS, ...allowTags].filter((t) => !removeTags.includes(t)))
    tagCache.set(key, tags)
  }

  const parser = new BlockParser()
  const root = parser.parse(markdown)
  const { transform, transformType } = options ?? {}
  if (transform && transformType) visit(root, transformType, transform)
  const html = render(root, {
    tags,
    highlight: options?.highlight,
    codeClassName: options?.codeClassName,
    markAuthoredAnchors: options?.markAuthoredAnchors,
    inlineInHtml,
    unsafe: options?.unsafe,
  })
  return options?.resolveHeadingLink ? resolveRenderedHeadingLinks(html, options.resolveHeadingLink) : html
}

/** Convert Markdown to a single-line label, omitting code blocks and preserving spaces at breaks. */
export const plainTextFromMarkdown = (markdown: string): string =>
  !markdown || PLAIN_PARAGRAPH.test(markdown) ? markdown : renderPlainText(parse(markdown))

const renderPlainText = (root: Root): string =>
  plainTextFromRenderedHtml(render(root, { tags: defaultTags, inlineInHtml }))

/** Prepare a single-line label and report whether it has richer content to display separately. */
export const getMarkdownPreview = (markdown: string): { text: string; hasFormatting: boolean } => {
  if (PLAIN_PARAGRAPH.test(markdown)) return { text: markdown, hasFormatting: false }

  const root = parse(markdown)
  const first = root.children[0]
  return {
    text: renderPlainText(root),
    hasFormatting:
      root.children.length !== 1 || first?.type !== 'paragraph' || first.children.some((node) => node.type !== 'text'),
  }
}

/**
 * Markdown inside raw HTML tags such as `<p>`, as the current pipeline treats it: the text is a
 * document of its own (its own references, raw HTML as text), and only a single paragraph
 * counts. The whitespace around it is kept, where the current pipeline trims it away.
 */
const inlineInHtml = (text: string): Inline[] | null => {
  const root = new BlockParser({ htmlAsText: true }).parse(text)
  const only = root.children[0]
  if (root.children.length !== 1 || only?.type !== 'paragraph') return null
  const lead = text.slice(0, text.length - trimStart(text, ' \t\r\n').length)
  const trail = text.slice(trimEnd(text, ' \t\r\n').length)
  return [
    ...(lead ? [{ type: 'text' as const, value: lead }] : []),
    ...only.children,
    ...(trail && trail !== text ? [{ type: 'text' as const, value: trail }] : []),
  ]
}

export const textFromNode = (node: Node): string => {
  if (node.type === 'text') return (node as Node & { value?: string }).value ?? ''
  const children = (node as { children?: Node[] }).children
  return Array.isArray(children) ? children.map(textFromNode).join('') : ''
}

export const getHeadings = (markdown: string, depth = 1): { depth: number; value: string }[] => {
  const nodes: { depth: number; value: string }[] = []
  visit(parse(markdown), 'heading', (node) => {
    const value = textFromNode(node)
    if (value) nodes.push({ depth: (node as Heading).depth ?? depth, value })
  })
  return nodes
}

/**
 * Splits a document into one section per top-level heading. Slices the
 * source by line instead of re-serializing an AST, so no Markdown stringifier
 * is needed and every section keeps its original text.
 */
export const splitContent = (markdown: string): string[] => {
  const lines = markdown.split(/\r\n|\r|\n/)
  const sections: string[] = []
  let cursor = 1
  const push = (from: number, to: number): void => {
    const chunk = lines
      .slice(from - 1, to)
      .join('\n')
      .trim()
    if (chunk) sections.push(chunk)
  }
  for (const node of parse(markdown).children) {
    if (node.type !== 'heading') continue
    push(cursor, node.position.start.line - 1)
    push(node.position.start.line, node.position.end.line)
    cursor = node.position.end.line + 1
  }
  push(cursor, lines.length)
  return sections
}
