import { type HtmlFromMarkdownOptions as PipelineOptions, htmlFromMarkdown as render } from '../pipeline'
import { highlight } from './highlight'

export {
  type Node,
  getHeadings,
  getMarkdownPreview,
  isHeading,
  plainTextFromMarkdown,
  splitContent,
  textFromNode,
} from '../pipeline'

/** Options for {@link htmlFromMarkdown}. */
export type HtmlFromMarkdownOptions = Omit<PipelineOptions, 'highlight' | 'codeClassName' | 'unsafe'>

/** Render sanitized HTML. The internal conformance-test option cannot disable sanitization here. */
export const htmlFromMarkdown = (markdown: string, options?: HtmlFromMarkdownOptions): string =>
  render(markdown, { ...options, highlight, codeClassName: 'custom-scroll', unsafe: false })
