import { createLocalization } from '@scalar/localization'
import type { ApiReferenceTranslations } from '@scalar/types/api-reference'

type Translations = {
  agentUploadConsent: NonNullable<ApiReferenceTranslations['agentUploadConsent']>
}

type TranslationKey = `agentUploadConsent.${keyof Translations['agentUploadConsent']}`

/** Uses the host reference's locale and overrides, with defaults for standalone Agent Chat. */
export const { useLocalization: useUploadConsentLocalization } = createLocalization<Translations, TranslationKey>({
  defaultLocale: 'en',
  rtlLocales: new Set(),
  localeTranslations: {
    en: {
      agentUploadConsent: {
        title: 'Upload API description?',
        fallbackDocumentTitle: 'API description',
        description:
          'Ask AI uploads this API description to {scalar}. Anyone with the link can access it. It is automatically deleted after 7 days.',
        agreement: 'By continuing, you agree to Scalar’s {terms} and {privacyPolicy}.',
        terms: 'Terms',
        privacyPolicy: 'Privacy Policy',
        cancel: 'Cancel',
        confirm: 'Upload and continue',
      },
    },
    'zh-TW': {
      agentUploadConsent: {
        title: '要上傳 API 描述文件嗎？',
        fallbackDocumentTitle: 'API 描述文件',
        description:
          '詢問 AI 會將此 API 描述文件上傳至 {scalar}。任何擁有連結的人都可以存取，文件會在 7 天後自動刪除。',
        agreement: '繼續即表示你同意 Scalar 的{terms}及{privacyPolicy}。',
        terms: '服務條款',
        privacyPolicy: '隱私權政策',
        cancel: '取消',
        confirm: '上傳並繼續',
      },
    },
    'zh-CN': {
      agentUploadConsent: {
        title: '上传 API 描述文档？',
        fallbackDocumentTitle: 'API 描述文档',
        description:
          '询问 AI 会将此 API 描述文档上传至 {scalar}。任何拥有链接的人都可以访问，文档将在 7 天后自动删除。',
        agreement: '继续即表示你同意 Scalar 的{terms}和{privacyPolicy}。',
        terms: '服务条款',
        privacyPolicy: '隐私政策',
        cancel: '取消',
        confirm: '上传并继续',
      },
    },
  },
})
