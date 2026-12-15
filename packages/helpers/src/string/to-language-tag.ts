import { parse } from 'bcp-47'

/** Resolve a configured locale to a language tag for an HTML lang attribute. */
export const toLanguageTag = (locale: unknown): string => {
  const normalized = typeof locale === 'string' ? locale.trim().replaceAll('_', '-') : ''
  // A locale with malformed subtags or a POSIX suffix may still identify its base language.
  const [baseLanguage] = normalized.split(/[-.@]/, 1)

  for (const candidate of new Set([normalized, baseLanguage])) {
    if (!candidate) {
      continue
    }

    try {
      return new Intl.Locale(candidate).toString()
    } catch (error) {
      if (!(error instanceof RangeError)) {
        throw error
      }

      // Intl accepts Unicode locale identifiers, which are a subset of HTML language tags.
      const { language, regular, irregular, variants, extensions } = parse(candidate.toLowerCase())
      if (
        (language || regular || irregular) &&
        variants.length === new Set(variants).size &&
        extensions.length === new Set(extensions.map(({ singleton }) => singleton)).size
      ) {
        return candidate
      }
    }
  }

  return 'en'
}
