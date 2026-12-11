import { decodeUriFragment } from '@scalar/helpers/json/decode-uri-fragment'
import type { Element as HastElement, ElementContent as HastElementContent, Root as HastRoot } from 'hast'
import { toText } from 'hast-util-to-text'
import type { Heading, Root as MdastRoot, RootContent as MdastRootContent, Node, PhrasingContent } from 'mdast'
import rehypeExternalLinks from 'rehype-external-links'
import rehypeFormat from 'rehype-format'
import rehypeParse from 'rehype-parse'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import remarkStringify from 'remark-stringify'
import { type Plugin, type Processor, unified } from 'unified'
import { SKIP, visit } from 'unist-util-visit'
import type { VFile } from 'vfile'

import { rehypeAlert } from '../rehype-alert'

type Options = {
  transform?: (node: Node) => Node
  type?: string
}

export type { Node } from 'mdast'

/**
 * Type-guard to check if a node is a heading.
 */
export const isHeading = (node: Node): node is Heading => {
  return node.type === 'heading' && 'depth' in node && 'children' in node
}

/**
 * Plugin to transform nodes in a Markdown AST
 */
const transformNodes =
  (options?: Readonly<Options> | null | undefined, ..._ignored: any[]) =>
  (tree: Node) => {
    if (!options?.transform || !options?.type) {
      return
    }

    visit(tree, options?.type, (node) => {
      options?.transform ? options?.transform(node) : node

      return SKIP
    })

    return
  }

const TAGS_WITH_INLINE_MARKDOWN = new Set(['dd', 'dt', 'li', 'p', 'summary', 'td', 'th'])
const MAY_CONTAIN_INLINE_MARKDOWN = /[`*_\[~]/

/**
 * Preserve HTML-like text in inline markdown by turning mdast `html` nodes into text nodes.
 */
const preserveHtmlLikeText = () => (tree: MdastRoot) => {
  visit(tree, 'html', (node, index, parent) => {
    if (typeof index !== 'number' || !parent || !('children' in parent) || !Array.isArray(parent.children)) {
      return
    }

    parent.children[index] = {
      type: 'text',
      value: node.value ?? '',
    } as MdastRootContent
  })
}

const inlineMarkdownProcessor = unified().use(remarkParse).use(remarkGfm).use(preserveHtmlLikeText).use(remarkRehype)
const htmlFragmentParser = unified().use(rehypeParse, { fragment: true })
const htmlFragmentStringifier = unified().use(rehypeStringify)

/**
 * Parse inline markdown and return children from the generated paragraph.
 */
const extractInlineChildrenFromMarkdown = (value: string): HastElementContent[] => {
  const tree = inlineMarkdownProcessor.runSync(inlineMarkdownProcessor.parse(value)) as HastRoot

  if (tree.children.length !== 1) {
    return []
  }

  const paragraph = tree.children.at(0)
  if (paragraph?.type !== 'element' || paragraph.tagName !== 'p') {
    return []
  }

  return paragraph.children
}

/**
 * Re-parses text nodes in selected HTML tags so inline markdown works in tags like <p>.
 */
const transformInlineMarkdownInHtml = () => (tree: HastRoot) => {
  visit(tree, 'element', (node: HastElement) => {
    if (!TAGS_WITH_INLINE_MARKDOWN.has(node.tagName)) {
      return
    }

    node.children = node.children.flatMap((child) => {
      if (child.type !== 'text' || !MAY_CONTAIN_INLINE_MARKDOWN.test(child.value)) {
        return [child]
      }

      const markdownChildren = extractInlineChildrenFromMarkdown(child.value)
      return markdownChildren.length ? markdownChildren : [child]
    })
  })
}

/**
 * Rewrites raw HTML strings so inline markdown parsing is only applied to raw HTML input.
 */
const transformInlineMarkdownInRawHtml = () => (tree: HastRoot) => {
  visit(tree, 'raw', (node) => {
    if (typeof node.value !== 'string' || !MAY_CONTAIN_INLINE_MARKDOWN.test(node.value)) {
      return
    }

    const htmlFragmentTree = htmlFragmentParser.parse(node.value) as HastRoot
    transformInlineMarkdownInHtml()(htmlFragmentTree)
    node.value = htmlFragmentStringifier.stringify(htmlFragmentTree)
  })
}

type HtmlFromMarkdownOptions = {
  removeTags?: string[]
  allowTags?: string[]
  transform?: (node: Node) => Node
  transformType?: string
  /** Resolve a decoded fragment without its leading hash to a heading ID in the description. */
  resolveHeadingLink?: (fragment: string) => string | undefined
  /**
   * Called with the language of each code block that rendered as plain text
   * because its grammar is not registered yet, once per language.
   *
   * Grammars are not bundled with this package, so load the language (for
   * example with `loadLanguage` from `@scalar/highlight/lazy`) and render again
   * to highlight it.
   */
  onMissingLanguage?: (lang: string) => void
}

/** Resolve rendered links, including Markdown reference links, once all heading IDs are known. */
const resolveHeadingLinks = (resolve: HtmlFromMarkdownOptions['resolveHeadingLink']) => (tree: HastRoot) => {
  if (!resolve) {
    return
  }

  const targets = new Set<string>()
  const links: HastElement[] = []
  visit(tree, 'element', (node) => {
    if (typeof node.properties.id === 'string') {
      targets.add(node.properties.id)
    }
    if (node.tagName === 'a') {
      if (typeof node.properties.name === 'string') {
        targets.add(node.properties.name)
      }
      links.push(node)
    }
  })

  for (const link of links) {
    const { href } = link.properties
    if (typeof href !== 'string' || !href.startsWith('#')) {
      continue
    }
    const rawFragment = href.slice(1)
    const fragment = decodeUriFragment(rawFragment)
    if (!fragment || targets.has(rawFragment) || targets.has(fragment)) {
      continue
    }
    const lowerCaseFragment = fragment.toLowerCase()
    const id = resolve(fragment) ?? (fragment === lowerCaseFragment ? undefined : resolve(lowerCaseFragment))
    if (id) {
      link.properties.href = `#${encodeURIComponent(id)}`
    }
  }
}

/**
 * Parse Markdown and embedded HTML into a sanitized tree shared by both renderers.
 */
const createMarkdownProcessor = (
  tagNames: string[],
  options?: HtmlFromMarkdownOptions,
): Processor<MdastRoot, MdastRoot, HastRoot> =>
  unified()
    // Parses markdown
    .use(remarkParse)
    // Support autolink literals, footnotes, strikethrough, tables and tasklists
    .use(remarkGfm)
    .use(transformNodes, {
      transform: options?.transform,
      type: options?.transformType,
    })
    // Allows any HTML tags
    .use(remarkRehype, { allowDangerousHtml: true })
    // Adds GitHub alerts
    .use(rehypeAlert)
    // Parse inline markdown only inside raw HTML fragments, not normal markdown output
    .use(transformInlineMarkdownInRawHtml)
    // Creates an HTML AST
    .use(rehypeRaw)
    // Removes disallowed tags
    .use(rehypeSanitize, {
      ...defaultSchema,
      // Don't prefix the heading ids
      clobberPrefix: '',
      // Makes it even more strict
      tagNames,
      attributes: {
        ...defaultSchema.attributes,
        abbr: ['title'],
        // Allow all class names while preserving the existing default attributes
        '*': [...(defaultSchema.attributes?.['*'] ?? []), 'className'],
      },
      // Strip content of dangerous elements, not just the tags
      strip: ['script', 'style', 'object', 'embed', 'form'],
    })

/** Build the Markdown to HTML pipeline. */
const createProcessor = (
  tagNames: string[],
  options: HtmlFromMarkdownOptions | undefined,
  highlight: Plugin<[], HastRoot>,
): Processor<MdastRoot, MdastRoot, HastRoot, HastRoot, string> =>
  createMarkdownProcessor(tagNames, options)
    .use(resolveHeadingLinks, options?.resolveHeadingLink)
    // Syntax highlighting
    .use(highlight)
    // Adds target="_blank" to external links
    .use(rehypeExternalLinks, { target: '_blank' })
    // Formats the HTML
    .use(rehypeFormat)
    // Converts the HTML AST to a string
    .use(rehypeStringify)

/**
 * Matches strings that CommonMark, GFM and this pipeline all render as a single plain paragraph.
 *
 * The point is to skip the whole markdown pipeline for the many short, plain
 * descriptions an API reference renders (property summaries such as "Integer
 * numbers."), where parsing, sanitising, highlighting and formatting cost far
 * more than the one paragraph they produce.
 *
 * The whitelist is deliberately conservative: a single line, no leading or
 * trailing whitespace, no run of two spaces, no character that markdown or the
 * serializer treats specially, and no block marker at the start. Every
 * CommonMark block construct needs a leading space, `#`, `>`, a bullet, an
 * ordered marker, `<`, a fence, a thematic break or a second line; every inline
 * construct needs `\`, a backtick, `*`, `_`, `[`, `]`, `<`, `&`, `~`, a hard
 * break or a GFM autolink literal (`www.`, `:/`, `mailto:`, `xmpp:`, `@`).
 * `rehype-stringify` escapes only `<` and `&` in text, and `rehype-format`
 * only collapses whitespace runs and trims block edges, both of which are
 * excluded here, so the fast path returns exactly what the pipeline returns.
 *
 * The `i` flag is load bearing: GFM matches the `www.`, `mailto:` and `xmpp:`
 * autolink prefixes case-insensitively, so the lookahead has to as well.
 * Unicode whitespace is written as escapes because a literal U+2028 or U+2029
 * inside a regular expression literal is a syntax error.
 */
const PLAIN_PARAGRAPH =
  // biome-ignore lint/suspicious/noControlCharactersInRegex: Control characters are intentionally matched to validate or sanitize input.
  /^(?![-+=]|\d{1,9}[.)](?:\s|$))(?!.*(?: {2}|:\/|www\.|mailto:|xmpp:))[^\s\\`*_\[\]<>&#~|@\x00-\x1f\x7f\u00a0\u1680\u2000-\u200b\u2028\u2029\u202f\u205f\u3000\ufeff](?:[^\\`*_\[\]<>&#~|@\t\n\v\f\r\x00-\x1f\x7f\u00a0\u1680\u2000-\u200b\u2028\u2029\u202f\u205f\u3000\ufeff]*[^\s\\`*_\[\]<>&#~|@\x00-\x1f\x7f\u00a0\u1680\u2000-\u200b\u2028\u2029\u202f\u205f\u3000\ufeff])?$/i

const plainTextProcessor = createMarkdownProcessor(defaultSchema.tagNames ?? []).freeze()

/** Convert Markdown to a single-line label, omitting code blocks and preserving spaces at breaks. */
export const plainTextFromMarkdown = (markdown: string): string => {
  if (!markdown || PLAIN_PARAGRAPH.test(markdown)) {
    return markdown
  }

  const tree = plainTextProcessor.runSync(plainTextProcessor.parse(markdown))
  visit(tree, 'element', (node, index, parent) => {
    if (node.tagName === 'pre' && index !== undefined && parent) {
      parent.children.splice(index, 1)
      return [SKIP, index]
    }
    return
  })

  return toText(tree).replace(/\s+/g, ' ').trim()
}

/**
 * Create a Markdown renderer with a syntax-highlighting plugin.
 *
 * Each renderer caches frozen processors for its highlighter. Calls with a
 * transform callback get a fresh processor because the callback belongs to the caller.
 */
export const createHtmlFromMarkdown = (
  highlight: Plugin<[], HastRoot>,
): ((markdown: string, options?: HtmlFromMarkdownOptions) => string) => {
  const processorCache = new Map<string, ReturnType<typeof createProcessor>>()

  return (markdown, options) => {
    // Add permitted tags and remove stripped ones
    const removeTags = options?.removeTags ?? []

    // Plain text needs none of the pipeline, and the caller can only observe the
    // returned string. A `transform` callback still has to see the AST, and a
    // caller that removes `p` expects the paragraph to be stripped, so both keep
    // the full pipeline.
    if (!options?.transform && !removeTags.includes('p') && PLAIN_PARAGRAPH.test(markdown)) {
      // Escape HTML text independently of which strings qualify for the shortcut.
      const escaped = markdown.replace(/[&<]/g, (character) => (character === '&' ? '&amp;' : '&lt;'))
      return `\n<p>${escaped}</p>\n`
    }

    const allowTags = options?.allowTags ?? []
    const tagNames = [...(defaultSchema.tagNames ?? []), ...allowTags].filter((t) => !removeTags.includes(t))

    if (options?.transform || options?.resolveHeadingLink) {
      return reportMissingLanguages(
        createProcessor(tagNames, options, highlight).processSync(markdown),
        options.onMissingLanguage,
      )
    }

    const key = [[...removeTags].sort().join(','), [...allowTags].sort().join(',')].join('|')

    let processor = processorCache.get(key)

    if (!processor) {
      processor = createProcessor(tagNames, undefined, highlight).freeze()
      processorCache.set(key, processor)
    }

    return reportMissingLanguages(processor.processSync(markdown), options?.onMissingLanguage)
  }
}

/** Hands the languages the highlighter could not highlight to the caller, and returns the HTML. */
const reportMissingLanguages = (file: VFile, onMissingLanguage: ((lang: string) => void) | undefined): string => {
  for (const lang of file.data.missingLanguages ?? []) {
    onMissingLanguage?.(lang)
  }

  return file.toString()
}

/**
 * Create a Markdown AST from a string.
 */
function getMarkdownAst(markdown: string): MdastRoot {
  return unified().use(remarkParse).use(remarkGfm).parse(markdown)
}

/**
 * Find all headings of a specific type in a Markdown AST.
 */
export function getHeadings(
  markdown: string,
  depth: number = 1,
): {
  depth: number
  value: string
}[] {
  const tree = getMarkdownAst(markdown)

  const nodes: {
    depth: number
    value: string
  }[] = []

  visit(tree, 'heading', (node) => {
    const text = textFromNode(node)

    if (text) {
      nodes.push({ depth: node.depth ?? depth, value: text })
    }
  })

  return nodes
}

/**
 * Extract plain text from a Markdown AST node (recursively).
 *
 * Handles headings with nested phrasing content such as links.
 */
export function textFromNode(node: Heading | PhrasingContent): string {
  if (node.type === 'text') {
    return node.value ?? ''
  }

  if ('children' in node && Array.isArray(node.children)) {
    return node.children.map((child) => textFromNode(child)).join('')
  }

  return ''
}

/**
 * Return multiple Markdown documents. Every heading should be its own document.
 */
export function splitContent(markdown: string) {
  const tree = getMarkdownAst(markdown)

  /** Sections */
  const sections: MdastRootContent[][] = []

  /** Nodes inside a section */
  let nodes: MdastRootContent[] = []

  tree.children?.forEach((node) => {
    // If the node is a heading, start a new section
    if (node.type === 'heading') {
      if (nodes.length) {
        sections.push(nodes)
      }

      sections.push([node])

      nodes = []
    }
    // Otherwise, add the node to the current section
    else {
      nodes.push(node)
    }
  })

  // Add any remaining nodes
  if (nodes.length) {
    sections.push(nodes)
  }

  return sections.map((section) => createDocument(section))
}

/**
 * Use remark to create a Markdown document from a list of nodes.
 */
function createDocument(nodes: MdastRootContent[]) {
  // Create the Markdown string
  const markdown = unified().use(remarkStringify).use(remarkGfm).stringify({
    type: 'root',
    children: nodes,
  })

  // Remove the whitespace
  return markdown.trim()
}
