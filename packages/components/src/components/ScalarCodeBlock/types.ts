import type { standardLanguages } from '@scalar/highlight/compat'

/** A standard language key supported by the highlighter */
export type StandardLanguageKey = keyof typeof standardLanguages

/** Plain-text tooltip on a complete syntax token at a UTF-16 source offset. */
export type CodeAnnotation = {
  offset: number
  text: string
}
