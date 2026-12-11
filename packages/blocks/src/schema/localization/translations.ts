import { ar } from './locales/ar'
import { de } from './locales/de'
import { en } from './locales/en'
import { es } from './locales/es'
import { fr } from './locales/fr'
import { ja } from './locales/ja'
import { pt } from './locales/pt'
import { ru } from './locales/ru'
import { zhCn } from './locales/zh-cn'
import { zhTw } from './locales/zh-tw'

/**
 * Built-in schema translations for every locale, bundled statically.
 *
 * @deprecated Importing this pulls every locale into your bundle. Use `schemaLocaleTranslations`, which
 * keeps English static and loads every other locale on demand.
 */
export const schemaTranslations = { en, de, es, fr, pt, ru, ar, 'zh-CN': zhCn, 'zh-TW': zhTw, ja }
