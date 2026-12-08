import { getMarkdownPreview } from '@scalar/markdown'

/** Create a text label for the disclosure and track formatting that needs the full panel. */
export const getResponseDescriptionPreview = (description: string): { text: string; hasFormatting: boolean } =>
  getMarkdownPreview(description)
