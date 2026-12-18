import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { RootContent } from 'mdast'

import { heading, text } from './markdown-nodes'
import type { DescriptionParser } from './parse-description'

/** Render all SDKs in the introduction, or only languages shown in an operation's request examples. */
export const renderSdkInstallation = async (
  info: OpenApiDocument['info'],
  description: DescriptionParser,
  languages?: ReadonlySet<string>,
): Promise<RootContent[]> => {
  const installation: RootContent[] = []
  const sdks = info['x-scalar-sdk-installation']
  for (const sdk of Array.isArray(sdks) ? sdks : []) {
    const lang = typeof sdk?.lang === 'string' && sdk.lang.trim()
    if (!lang || (languages && !languages.has(lang.toLowerCase()))) {
      continue
    }
    const instructions = typeof sdk.description === 'string' ? await description(sdk.description) : []
    // Legacy SDK entries can supply a literal install command alongside the Markdown.
    if (typeof sdk.source === 'string' && sdk.source.trim()) {
      instructions.push({ type: 'code', value: sdk.source.trim() })
    }
    if (instructions.length) {
      const label = typeof sdk.label === 'string' && sdk.label.trim()
      installation.push(heading(3, text(label || lang)), ...instructions)
    }
  }
  return installation.length ? [heading(2, text('SDK installation')), ...installation] : []
}
