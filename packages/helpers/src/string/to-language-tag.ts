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
    }
  }

  return 'en'
}
