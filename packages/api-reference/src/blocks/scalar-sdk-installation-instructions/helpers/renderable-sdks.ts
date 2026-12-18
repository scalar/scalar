import { getSdkInstallationEntries } from '@scalar/workspace-store/helpers/get-sdk-installation-entries'
import type { XScalarSdkInstallation } from '@scalar/workspace-store/schemas/extensions/document/x-scalar-sdk-installation'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import type { WorkspaceDocument } from '@scalar/workspace-store/schemas/workspace'

/** The array shape stored under `x-scalar-sdk-installation`. */
type SdkInstallationList = NonNullable<XScalarSdkInstallation['x-scalar-sdk-installation']>

/** A renderable SDK entry whose `description` is the resolved Markdown to show. */
type RenderableSdk = {
  lang: string
  label: string
  description: string
}

/**
 * Wrap a raw install command in a fenced code block.
 *
 * The fence uses a run of backticks longer than the longest run inside the
 * source, so a `source` that itself contains backticks (or a nested fence)
 * still renders as a single code block instead of breaking out of it.
 */
const toFencedCodeBlock = (source: string): string => {
  const longestRun = Math.max(0, ...[...source.matchAll(/`+/g)].map((match) => match[0].length))
  const fence = '`'.repeat(Math.max(3, longestRun + 1))

  return `${fence}\n${source}\n${fence}`
}

/** The API Reference displays each SDK's instructions in one Markdown panel. */
export const getRenderableSdks = (entries: SdkInstallationList | undefined): RenderableSdk[] =>
  getSdkInstallationEntries(entries).map(({ lang, label, description, source }) => ({
    lang,
    label,
    description: [description, source && toFencedCodeBlock(source)].filter(Boolean).join('\n\n'),
  }))

/**
 * Whether a document already lists SDK installation instructions worth showing.
 *
 * Uses the same rule as the introduction, which swaps the client libraries for these
 * instructions, so "Generate SDK" disappears exactly when the document documents its own SDKs.
 * AsyncAPI documents have no such extension and never count.
 */
export const hasRenderableSdks = (document: WorkspaceDocument | undefined): boolean =>
  isOpenApiDocument(document) && getRenderableSdks(document.info?.['x-scalar-sdk-installation']).length > 0
