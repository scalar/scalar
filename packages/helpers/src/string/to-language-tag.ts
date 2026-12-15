// Match the BCP 47 structure and the irregular grandfathered tags from RFC 5646.
const languageTag =
  /^(?:(?:[a-z]{2,3}(?:-[a-z]{3}){0,3}|[a-z]{4,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|[0-9]{3}))?((?:-(?:[a-z0-9]{5,8}|[0-9][a-z0-9]{3}))*)((?:-[0-9a-wy-z](?:-[a-z0-9]{2,8})+)*)(?:-x(?:-[a-z0-9]{1,8})+)?|en-gb-oed|i-(?:ami|bnn|default|enochian|hak|klingon|lux|mingo|navajo|pwn|tao|tay|tsu)|sgn-(?:be-fr|be-nl|ch-de))$/i

const isLanguageTag = (candidate: string): boolean => {
  const match = languageTag.exec(candidate)
  if (!match) {
    return false
  }

  const [, variants = '', extensions = ''] = match
  const variantSubtags = variants.toLowerCase().split('-')
  const extensionSingletons = extensions.toLowerCase().match(/-[0-9a-wy-z]-/g) ?? []
  return (
    variantSubtags.length === new Set(variantSubtags).size &&
    extensionSingletons.length === new Set(extensionSingletons).size
  )
}

/** Resolve a configured locale to a language tag for an HTML lang attribute. */
export const toLanguageTag = (locale: unknown): string => {
  const normalized = typeof locale === 'string' ? locale.trim().replaceAll('_', '-') : ''
  if (isLanguageTag(normalized)) {
    return normalized
  }

  // A locale with malformed subtags or a POSIX suffix may still identify its base language.
  const [baseLanguage = ''] = normalized.split(/[-.@]/, 1)
  return isLanguageTag(baseLanguage) ? baseLanguage : 'en'
}
