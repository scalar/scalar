import { getSdkInstallationEntries } from '@scalar/workspace-store/helpers/get-sdk-installation-entries'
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
  for (const sdk of getSdkInstallationEntries(info['x-scalar-sdk-installation'])) {
    if (languages && !languages.has(sdk.lang.toLowerCase())) {
      continue
    }
    const instructions = await description(sdk.description)
    // Legacy SDK entries can supply a literal install command alongside the Markdown.
    if (sdk.source) {
      instructions.push({ type: 'code', value: sdk.source })
    }
    if (instructions.length) {
      installation.push(heading(3, text(sdk.label)), ...instructions)
    }
  }
  return installation.length ? [heading(2, text('SDK installation')), ...installation] : []
}
