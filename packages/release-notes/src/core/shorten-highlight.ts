/**
 * Clause separators we prefer to cut at, so a shortened highlight still reads as a finished thought.
 * The cut keeps the text before the separator.
 */
const CLAUSE_BREAKS = ['; ', ' — ', ': ', ', '] as const

/** Trailing characters that would look odd right before the period we add. */
const TRAILING_PUNCTUATION = /[\s.,;:!?…—–-]+$/u

const isHighSurrogate = (code: number): boolean => code >= 0xd800 && code <= 0xdbff

/**
 * Walk the text once and record, for every index, whether cutting there leaves balanced Markdown:
 * no open code span and no unclosed `[` or `(`. Brackets inside a code span are literal text, so
 * they do not count. A stray closing bracket never pushes the depth below zero, which keeps one
 * odd character in the source from making every later position look unsafe.
 */
const findSafeCutPositions = (text: string): boolean[] => {
  const safe: boolean[] = Array.from({ length: text.length + 1 }, () => false)
  let inCode = false
  let squareDepth = 0
  let parenDepth = 0

  for (let index = 0; index <= text.length; index++) {
    // A cut never lands between the two halves of a surrogate pair.
    const splitsPair = index > 0 && index < text.length && isHighSurrogate(text.charCodeAt(index - 1))
    safe[index] = !inCode && squareDepth === 0 && parenDepth === 0 && !splitsPair

    const char = text[index]
    if (char === '`') {
      inCode = !inCode
    } else if (!inCode) {
      if (char === '[') {
        squareDepth++
      } else if (char === ']') {
        squareDepth = Math.max(0, squareDepth - 1)
      } else if (char === '(') {
        parenDepth++
      } else if (char === ')') {
        parenDepth = Math.max(0, parenDepth - 1)
      }
    }
  }

  return safe
}

/**
 * Last resort for text with no balanced cut point inside the budget, for example a highlight that
 * opens with one long code span. Drop the delimiters left open by the cut rather than leave broken
 * Markdown behind.
 */
const removeUnclosedDelimiters = (text: string): string => {
  const square: number[] = []
  const paren: number[] = []
  let openCode: number | null = null

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (char === '`') {
      openCode = openCode === null ? index : null
    } else if (openCode === null) {
      if (char === '[') {
        square.push(index)
      } else if (char === ']') {
        square.pop()
      } else if (char === '(') {
        paren.push(index)
      } else if (char === ')') {
        paren.pop()
      }
    }
  }

  const unclosed = new Set([...square, ...paren, ...(openCode === null ? [] : [openCode])])
  // Only ASCII delimiters are removed, so working in code units keeps surrogate pairs intact.
  return text
    .split('')
    .filter((_, index) => !unclosed.has(index))
    .join('')
}

/**
 * Shorten a highlight so it fits in `maxLength` characters (UTF-16 code units, the unit the
 * schema counts), for the rare case where a model keeps writing an overlong bullet. The result is
 * deterministic, so the same input always produces the same note.
 *
 * Rules, in order of preference:
 * 1. Cut at the last clause break (`; `, ` — `, `: `, `, `) that fits and keeps at least half of
 *    the budget, so the bullet ends on a complete clause.
 * 2. Otherwise cut at the last word boundary that fits.
 * 3. Otherwise make a hard cut.
 *
 * A cut never leaves an open code span or an unbalanced `[`/`]` or `(`/`)`, and never splits a
 * surrogate pair. Trailing punctuation and spaces are trimmed and the result ends with a period.
 * Text that already fits is returned unchanged.
 *
 * @example
 * shortenHighlight('Imports are faster, caching is smarter, and the CLI is new.', 45)
 * // 'Imports are faster, caching is smarter.'
 */
export const shortenHighlight = (text: string, maxLength: number): string => {
  if (!Number.isInteger(maxLength) || maxLength < 1) {
    throw new RangeError(`maxLength must be a positive integer, received ${String(maxLength)}.`)
  }
  if (text.length <= maxLength) {
    return text
  }

  // Leave room for the closing period.
  const budget = maxLength - 1
  const safe = findSafeCutPositions(text)
  const fits = (index: number): boolean => index > 0 && index <= budget && safe[index] === true

  const finish = (cut: string): string => `${cut.replace(TRAILING_PUNCTUATION, '')}.`

  // 1. The last clause break that fits. A break very early in the sentence would throw away most
  //    of the highlight, so it only wins when it keeps at least half of the budget.
  let clauseCut = -1
  for (const separator of CLAUSE_BREAKS) {
    let index = text.lastIndexOf(separator, budget)
    while (index > 0 && !fits(index)) {
      index = text.lastIndexOf(separator, index - 1)
    }
    if (fits(index)) {
      clauseCut = Math.max(clauseCut, index)
    }
  }
  if (clauseCut >= Math.ceil(budget / 2)) {
    const result = finish(text.slice(0, clauseCut))
    if (result.length > 1) {
      return result
    }
  }

  // 2. The last word boundary that fits.
  for (let index = Math.min(budget, text.length - 1); index > 0; index--) {
    if (text[index] === ' ' && fits(index)) {
      const result = finish(text.slice(0, index))
      if (result.length > 1) {
        return result
      }
    }
  }

  // 3. A hard cut at the last balanced position that fits.
  for (let index = budget; index > 0; index--) {
    if (fits(index)) {
      const result = finish(text.slice(0, index))
      if (result.length > 1) {
        return result
      }
    }
  }

  // Nothing balanced fits at all, so cut anyway and drop the delimiters the cut left open.
  const hardCut = isHighSurrogate(text.charCodeAt(budget - 1)) ? budget - 1 : budget
  return finish(removeUnclosedDelimiters(text.slice(0, hardCut)))
}
