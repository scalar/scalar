import type { standardLanguages } from '@scalar/highlight/compat'

/** A standard language key supported by the highlighter */
export type StandardLanguageKey = keyof typeof standardLanguages

/** Plain-text tooltip on a property-name token. */
export type CodeAnnotation = {
  /** UTF-16 offset of the property-name token in the displayed code. */
  offset: number
  /** Markdown description presented as plain text in the tooltip. */
  text: string
}
