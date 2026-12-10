import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import { type DocumentLoadOptions, loadDocument } from './load-document'
import { createDocumentRenderer } from './render-document'
import type { OpenApiRenderOptions } from './select-document'

type AnyDocument = OpenApiDocument | Record<string, unknown> | string
/** A resolved API description that can render multiple pages without loading it again. */
export type OpenApiMarkdownRenderer = {
  render: (options?: OpenApiRenderOptions) => Promise<string>
}

/**
 * Load and resolve an API description once, then render any number of selections.
 * Each renderer owns its document; create a new renderer to pick up source changes.
 */
export const createOpenApiMarkdownRenderer = async (
  input: AnyDocument,
  options?: DocumentLoadOptions,
): Promise<OpenApiMarkdownRenderer> => {
  return { render: createDocumentRenderer(await loadDocument(input, options)) }
}

/** Generate Markdown from an API description, optionally scoped to a single page. */
export const createMarkdownFromOpenApi = async (
  input: AnyDocument,
  options?: OpenApiRenderOptions & { documentLoading?: DocumentLoadOptions },
): Promise<string> => {
  const { documentLoading, ...renderOptions } = options ?? {}
  const renderer = await createOpenApiMarkdownRenderer(input, documentLoading)
  return renderer.render(renderOptions)
}
