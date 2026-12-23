/** Matches inline code, including spans delimited by more than one backtick. */
const INLINE_CODE = /(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)/g

/**
 * Strips inline Markdown formatting to extract plain text.
 *
 * Handles: links, images, bold/italic, inline code, strikethrough, and HTML tags.
 */
function stripInlineMarkdown(text: string): string {
  // The content of inline code is literal, so set it aside while the other formatting is stripped.
  const codeSpans: string[] = []

  return (
    text
      .replace(INLINE_CODE, (_match, _fence, code: string) => `\0${codeSpans.push(code) - 1}\0`)
      // Images: ![alt](url) → alt
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      // Links: [text](url) → text
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      // Bold/italic combos: ***text***
      .replace(/(\*{3})(.+?)\1/g, '$2')
      // Bold: **text**
      .replace(/(\*{2})(.+?)\1/g, '$2')
      // Italic: *text*
      .replace(/(\*)(.+?)\1/g, '$2')
      // Underscores only add emphasis around whole words: _text_, but not snake_case_text
      .replace(/(?<![\p{L}\p{N}_])(_{1,3})(?!_)(.+?)(?<!_)\1(?![\p{L}\p{N}_])/gu, '$2')
      // Strikethrough: ~~text~~
      .replace(/~~(.+?)~~/g, '$1')
      // HTML tags
      .replace(/<[^>]+>/g, '')
      // Remove any remaining angle brackets to avoid partial/malformed HTML fragments
      .replace(/[<>]/g, '')
      // Inline code: `code`
      .replace(/\0(\d+)\0/g, (_match, index: string) => codeSpans[Number(index)] ?? '')
      .trim()
  )
}

/**
 * Extract all headings from a Markdown string without any library dependencies.
 *
 * Correctly skips headings inside fenced code blocks (``` or ~~~) and
 * indented code blocks (4+ spaces or tab).
 */
export function getMarkdownHeadings(markdown: string): {
  depth: number
  value: string
}[] {
  const lines = markdown.split(/\r?\n/)
  const headings: { depth: number; value: string }[] = []

  let inFencedBlock = false
  let fenceChar = ''
  let fenceLength = 0

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? ''
    const trimmed = line.trimStart()

    if (!inFencedBlock) {
      const fence = /^(`{3,}|~{3,})/.exec(trimmed)?.[1]
      if (fence) {
        inFencedBlock = true
        fenceChar = fence.charAt(0)
        fenceLength = fence.length
        continue
      }
    } else {
      const closeFence = /^(`{3,}|~{3,})\s*$/.exec(trimmed)?.[1]
      if (closeFence && closeFence[0] === fenceChar && closeFence.length >= fenceLength) {
        inFencedBlock = false
      }
      continue
    }

    // Skip indented code blocks (4 spaces or 1 tab)
    if (/^(?: {4}|\t)/.test(line)) {
      continue
    }

    // Match ATX headings: 1-6 # characters followed by a space
    const headingMatch = /^(#{1,6})\s+(.+?)(?:\s+#+\s*)?$/.exec(trimmed)
    const hashes = headingMatch?.[1]
    const rawText = headingMatch?.[2]
    if (hashes && rawText) {
      const value = stripInlineMarkdown(rawText)
      if (value) {
        headings.push({
          depth: hashes.length,
          value,
        })
      }

      continue
    }

    // Match setext headings:
    // Heading level 1: Text followed by ===
    // Heading level 2: Text followed by ---
    const nextLine = lines[index + 1]
    if (!nextLine || /^(?: {4}|\t)/.test(nextLine)) {
      continue
    }

    const underline = /^(=+|-+)\s*$/.exec(nextLine.trim())?.[1]
    if (!underline) {
      continue
    }

    const value = stripInlineMarkdown(trimmed)
    if (!value) {
      continue
    }

    headings.push({
      depth: underline[0] === '=' ? 1 : 2,
      value,
    })
    index++
  }

  return headings
}
