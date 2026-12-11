import { schemaLocaleTranslations } from '@scalar/blocks/schema'
import { externalExampleTranslations } from '@scalar/blocks/shared'
import type { LocaleTranslationsSource } from '@scalar/localization'
import type { ApiReferenceBuiltInLocale, ApiReferenceTranslations } from '@scalar/types/api-reference'

import { en } from './locales/en'

/** A built-in API Reference dictionary before adding strings shared with Blocks. */
export type ReferenceTranslations = Omit<ApiReferenceTranslations, 'schema' | 'externalExample'>

/**
 * Loads the reference and schema dictionaries together. Consumers inherit the reference provider's
 * translations, so it also includes the shared strings for schemas and external examples.
 */
const loadReferenceLocale = async (
  locale: Exclude<ApiReferenceBuiltInLocale, 'en'>,
  loadReference: () => Promise<ReferenceTranslations>,
): Promise<ApiReferenceTranslations> => {
  const [reference, { schema }] = await Promise.all([loadReference(), schemaLocaleTranslations[locale]()])
  return { ...reference, schema, externalExample: externalExampleTranslations[locale].externalExample }
}

/**
 * Built-in API Reference translations. English is static because it is the fallback rendered while any
 * other locale loads; every other locale is loaded on first use as its own `import()` chunk.
 */
export const localeTranslations = {
  en: {
    ...en,
    schema: schemaLocaleTranslations.en.schema,
    externalExample: externalExampleTranslations.en.externalExample,
  },
  ru: () => loadReferenceLocale('ru', () => import('./locales/ru').then(({ ru }) => ru)),
  es: () => loadReferenceLocale('es', () => import('./locales/es').then(({ es }) => es)),
  fr: () => loadReferenceLocale('fr', () => import('./locales/fr').then(({ fr }) => fr)),
  de: () => loadReferenceLocale('de', () => import('./locales/de').then(({ de }) => de)),
  'zh-CN': () => loadReferenceLocale('zh-CN', () => import('./locales/zh-cn').then(({ zhCn }) => zhCn)),
  'zh-TW': () => loadReferenceLocale('zh-TW', () => import('./locales/zh-tw').then(({ zhTw }) => zhTw)),
  ar: () => loadReferenceLocale('ar', () => import('./locales/ar').then(({ ar }) => ar)),
  pt: () => loadReferenceLocale('pt', () => import('./locales/pt').then(({ pt }) => pt)),
  ja: () => loadReferenceLocale('ja', () => import('./locales/ja').then(({ ja }) => ja)),
} satisfies Record<ApiReferenceBuiltInLocale, LocaleTranslationsSource<ApiReferenceTranslations>>

export const DEFAULT_LOCALE: ApiReferenceBuiltInLocale = 'en'

export const RTL_LOCALES = new Set(['ar', 'fa', 'he', 'ur'])
