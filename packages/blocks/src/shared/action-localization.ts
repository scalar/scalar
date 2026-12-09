import { createLocalization } from '@scalar/localization'
import type { ApiReferenceTranslationKey } from '@scalar/types/api-reference'

/** English clipboard action labels shared with API Reference. */
export const actionTranslations = {
  copyAsMarkdown: 'Copy as Markdown',
  copied: 'Copied',
  copyMarkdownFailed: 'Failed to copy Markdown',
  preparingMarkdown: 'Preparing Markdown…',
  copyLink: 'Copy link',
}

const en = { actions: actionTranslations }
type ActionTranslationKey = Extract<ApiReferenceTranslationKey, `actions.${keyof typeof actionTranslations}`>

/** Inherits the host locale and overrides, with an English fallback for standalone blocks. */
export const { useLocalization: useActionLocalization } = createLocalization<typeof en, ActionTranslationKey>({
  localeTranslations: { en },
  defaultLocale: 'en',
  rtlLocales: new Set(['ar', 'fa', 'he', 'ur']),
  logPrefix: '[@scalar/blocks/actions]',
})
