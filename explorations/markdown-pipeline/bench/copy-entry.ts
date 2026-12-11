/** What the Copy as Markdown harness compares, built once per side with `@scalar/markdown` aliased. */
import { htmlFromMarkdown } from '@scalar/markdown'
import { createMarkdownSerializer, mdastFromHtml, parseMarkdown } from '@scalar/markdown/convert'

import { createMarkdownFromAsyncApi } from '../../../packages/asyncapi-to-markdown/src/index'
import { htmlFromMarkdown as renderForConformance } from '../../../packages/markdown/src/pipeline'
import { createMarkdownFromOpenApi } from '../../../packages/openapi-to-markdown/src/create-markdown-from-openapi'
import { createDescriptionParser } from '../../../packages/openapi-to-markdown/src/parse-description'

export {
  createDescriptionParser,
  createMarkdownFromAsyncApi,
  createMarkdownFromOpenApi,
  createMarkdownSerializer,
  htmlFromMarkdown,
  mdastFromHtml,
  parseMarkdown,
  renderForConformance,
}
