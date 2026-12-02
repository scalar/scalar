const UNITS = ['B', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'] as const
const INTL_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'] as const

const formatByteValue = (value: number, unitIndex: number, locale?: string): string => {
  const suffix = UNITS[unitIndex]
  if (locale) {
    try {
      const intlLocale = new Intl.Locale(locale.replaceAll('_', '-'))
      // Keep the familiar English abbreviations and fall back to SI symbols beyond petabytes.
      const unit = intlLocale.language === 'en' ? undefined : INTL_UNITS[unitIndex]
      const options = { maximumSignificantDigits: 21, useGrouping: false } as const
      return unit
        ? new Intl.NumberFormat(intlLocale, { ...options, style: 'unit', unit, unitDisplay: 'short' }).format(value)
        : `${new Intl.NumberFormat(intlLocale, options).format(value)} ${suffix}`
    } catch (error) {
      if (!(error instanceof RangeError)) {
        throw error
      }
      // A custom locale identifier may not be usable by Intl.
    }
  }
  return `${value} ${suffix}`
}

/**
 * Format a byte count as a human-readable decimal value, optionally localizing it.
 * @example formatBytes(1025) -> 1.02 kB
 * @example formatBytes(1030, 3, 'fr') -> 1,03 ko
 */
export const formatBytes = (value: number, precision = 3, locale?: string): string => {
  if (!Number.isFinite(value) || value <= 0) {
    return formatByteValue(0, 0, locale)
  }

  // toPrecision rounding can push the value to 1000, overflowing the current unit
  let unitIndex = Math.max(0, Math.min(Math.floor(Math.log10(value) / 3), UNITS.length - 1))
  const normalizedValue = Number((value / 1000 ** unitIndex).toPrecision(precision))

  if (normalizedValue >= 1000 && unitIndex < UNITS.length - 1) {
    unitIndex += 1
  }

  return formatByteValue(Number((value / 1000 ** unitIndex).toPrecision(precision)), unitIndex, locale)
}
