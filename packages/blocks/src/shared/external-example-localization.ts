import { createLocalization } from '@scalar/localization'
import type { ApiReferenceBuiltInLocale, ApiReferenceTranslations } from '@scalar/types/api-reference'

type ExternalExampleTranslations = Required<Pick<ApiReferenceTranslations, 'externalExample'>>
type ExternalExampleTranslationKey = `externalExample.${keyof ExternalExampleTranslations['externalExample']}`

const localeTranslations = {
  en: {
    externalExample: {
      loading: 'Loading example…',
      loadFailed: 'Could not load this example.',
      retry: 'Retry',
      requestLabel: 'Request',
    },
  },
  de: {
    externalExample: {
      loading: 'Beispiel wird geladen…',
      loadFailed: 'Das Beispiel konnte nicht geladen werden.',
      retry: 'Erneut versuchen',
      requestLabel: 'Anfrage',
    },
  },
  es: {
    externalExample: {
      loading: 'Cargando ejemplo…',
      loadFailed: 'No se pudo cargar este ejemplo.',
      retry: 'Reintentar',
      requestLabel: 'Solicitud',
    },
  },
  fr: {
    externalExample: {
      loading: 'Chargement de l’exemple…',
      loadFailed: 'Impossible de charger cet exemple.',
      retry: 'Réessayer',
      requestLabel: 'Requête',
    },
  },
  pt: {
    externalExample: {
      loading: 'Carregando exemplo…',
      loadFailed: 'Não foi possível carregar este exemplo.',
      retry: 'Tentar novamente',
      requestLabel: 'Solicitação',
    },
  },
  ru: {
    externalExample: {
      loading: 'Загрузка примера…',
      loadFailed: 'Не удалось загрузить этот пример.',
      retry: 'Повторить попытку',
      requestLabel: 'Запрос',
    },
  },
  ar: {
    externalExample: {
      loading: 'جارٍ تحميل المثال…',
      loadFailed: 'تعذّر تحميل هذا المثال.',
      retry: 'إعادة المحاولة',
      requestLabel: 'الطلب',
    },
  },
  'zh-CN': {
    externalExample: {
      loading: '正在加载示例…',
      loadFailed: '无法加载此示例。',
      retry: '重试',
      requestLabel: '请求',
    },
  },
  'zh-TW': {
    externalExample: {
      loading: '正在載入範例…',
      loadFailed: '無法載入此範例。',
      retry: '重試',
      requestLabel: '請求',
    },
  },
} satisfies Record<ApiReferenceBuiltInLocale, ExternalExampleTranslations>

/** Shares external-example copy across API Reference, API Client, and standalone blocks. */
export const { useLocalization: useExternalExampleLocalization } = createLocalization<
  ExternalExampleTranslations,
  ExternalExampleTranslationKey
>({
  localeTranslations,
  defaultLocale: 'en',
  rtlLocales: new Set(['ar', 'fa', 'he', 'ur']),
  logPrefix: '[@scalar/blocks/external-example]',
})
