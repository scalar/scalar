/** `@scalar/markdown` as the Copy as Markdown packages saw it before: the unified converters. */
import type { Root } from 'mdast'

import { htmlFromMarkdown } from '../../../packages/markdown/src/markdown/index'
import { createMarkdownSerializer, mdastFromHtml, parseMarkdown } from './copy-baseline'

export { createMarkdownSerializer, htmlFromMarkdown, mdastFromHtml, parseMarkdown }

export const mdastFromMarkdownWithHtml = (markdown: string, removeTags?: string[]): Root =>
  mdastFromHtml(htmlFromMarkdown(markdown, { removeTags }))
