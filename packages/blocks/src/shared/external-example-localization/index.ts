import { createLocalization } from '@scalar/localization'
import type { ApiReferenceTranslationKey, ApiReferenceTranslations } from '@scalar/types/api-reference'

import { externalExampleTranslations } from './translations'

/** Inherits the host locale and overrides, with an English fallback for standalone blocks. */
export const { useLocalization: useExternalExampleLocalization } = createLocalization<
  Pick<ApiReferenceTranslations, 'externalExample'>,
  Extract<ApiReferenceTranslationKey, `externalExample.${string}`>
>({
  localeTranslations: externalExampleTranslations,
  defaultLocale: 'en',
  rtlLocales: new Set(['ar', 'fa', 'he', 'ur']),
  logPrefix: '[@scalar/blocks/external-example]',
})
