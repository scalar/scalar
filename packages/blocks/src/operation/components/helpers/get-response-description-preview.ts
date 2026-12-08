import { parseMarkdown, plainTextFromMarkdown } from '@scalar/markdown'

/** Create a text label for the disclosure and track formatting that needs the full panel. */
export const getResponseDescriptionPreview = (description: string): { text: string; hasFormatting: boolean } => {
  const tree = parseMarkdown(description)
  const firstBlock = tree.children[0]
  return {
    text: plainTextFromMarkdown(description),
    hasFormatting:
      tree.children.length !== 1 ||
      firstBlock?.type !== 'paragraph' ||
      firstBlock.children.some((node) => node.type !== 'text'),
  }
}
