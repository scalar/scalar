import { format } from 'jsonc-parser'

const jsoncFormatOptions = {
  tabSize: 2,
  insertSpaces: true,
  eol: '\n',
} as const

/**
 * Pretty-print JSON/JSONC for preview without round-tripping through JSON.parse,
 * so digit sequences in large integers stay exact in the string.
 */
export function prettifyJsoncString(content: string): string {
  try {
    const edits = format(content, undefined, jsoncFormatOptions)
    if (edits.length === 0) {
      return content
    }

    // format emits edits in source order. Assemble them without repeatedly copying the body.
    const parts: string[] = []
    let offset = 0
    for (const edit of edits) {
      if (edit.offset < offset) {
        return content
      }
      parts.push(content.slice(offset, edit.offset), edit.content)
      offset = edit.offset + edit.length
    }
    parts.push(content.slice(offset))
    return parts.join('')
  } catch {
    return content
  }
}
