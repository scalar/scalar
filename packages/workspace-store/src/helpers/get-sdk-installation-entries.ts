import type { XScalarSdkInstallation } from '@/schemas/extensions/document/x-scalar-sdk-installation'

type SdkInstallationEntry = {
  lang: string
  label: string
  description: string
  source: string
}

/** Keep Markdown and literal commands separate so each renderer can fence the command safely. */
export const getSdkInstallationEntries = (
  entries: XScalarSdkInstallation['x-scalar-sdk-installation'],
): SdkInstallationEntry[] => {
  if (!Array.isArray(entries)) {
    return []
  }

  return entries.flatMap((sdk) => {
    const lang = typeof sdk?.lang === 'string' && sdk.lang.trim()
    if (!lang) {
      return []
    }

    // Indentation can be significant in Markdown descriptions.
    const description = typeof sdk.description === 'string' && sdk.description.trim() ? sdk.description : ''
    const source = typeof sdk.source === 'string' ? sdk.source.trim() : ''
    const label = (typeof sdk.label === 'string' && sdk.label.trim()) || lang
    return description || source ? [{ lang, label, description, source }] : []
  })
}
