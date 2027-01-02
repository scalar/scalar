import type { ApiReferenceBuiltInLocale, ApiReferenceTranslations } from '@scalar/types/api-reference'

import { ar } from './locales/ar'
import { de } from './locales/de'
import { en } from './locales/en'
import { es } from './locales/es'
import { fr } from './locales/fr'
import { hu } from './locales/hu'
import { ja } from './locales/ja'
import { pt } from './locales/pt'
import { ru } from './locales/ru'
import { zhCn } from './locales/zh-cn'
import { zhTw } from './locales/zh-tw'

/** Built-in external example status translations, shared with the API Reference dictionary. */
export const externalExampleTranslations = {
  en,
  de,
  es,
  fr,
  pt,
  ru,
  ar,
  'zh-CN': zhCn,
  'zh-TW': zhTw,
  ja,
  hu,
} satisfies Record<ApiReferenceBuiltInLocale, Pick<ApiReferenceTranslations, 'externalExample'>>
