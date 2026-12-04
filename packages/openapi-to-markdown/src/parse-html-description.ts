import { mdastFromMarkdownWithHtml } from '@scalar/markdown/convert'
import type { Root } from 'mdast'

/** Compatibility path loaded only for descriptions containing HTML or Scalar alerts. */
export const parseHtmlDescription = (value: string): Root => mdastFromMarkdownWithHtml(value, ['img', 'picture'])
