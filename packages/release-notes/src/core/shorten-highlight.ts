/**
 * Clause separators we prefer to cut at, so a shortened highlight still reads as a finished thought.
 * The cut keeps the text before the separator.
 */
const CLAUSE_BREAKS = ['; ', ' — ', ': ', ', '] as const

/**
 * Trailing characters that would look odd right before the period we add. An opening bracket here
 * can only be a literal one with no partner, and it would dangle.
 */
const TRAILING_PUNCTUATION = /[\s.,;:!?…—–([-]+$/u

/**
 * A matched pair of Markdown delimiters. The opener starts at `open` and the closer at `close`. Both
 * are `length` characters long: one for a bracket, the run length for a code span.
 */
type Span = { open: number; close: number; length: number }

const isHighSurrogate = (code: number): boolean => code >= 0xd800 && code <= 0xdbff

/**
 * Pair the Markdown delimiters across the whole text. Code spans follow the CommonMark rule: a run
 * of backticks closes at the next run of the same length, so a double-backtick span may hold a
 * single backtick. Square brackets and parentheses pair up outside code spans. A delimiter that
 * never finds its partner is a literal character (for example the backtick in "Don`t" or the
 * parenthesis in "3.1 (and"), so it does not stop us from cutting after it.
 */
const findSpans = (text: string): Span[] => {
  const spans: Span[] = []
  const runs = [...text.matchAll(/`+/g)].map((match) => ({ index: match.index, length: match[0].length }))
  const codeRanges: Array<[number, number]> = []

  for (let i = 0; i < runs.length; i++) {
    const opener = runs[i]
    if (!opener) {
      continue
    }
    const closerIndex = runs.findIndex((run, j) => j > i && run.length === opener.length)
    const closer = runs[closerIndex]
    if (closer) {
      spans.push({ open: opener.index, close: closer.index, length: opener.length })
      codeRanges.push([opener.index, closer.index + closer.length])
      // Runs inside the span are literal text, so carry on after the closer.
      i = closerIndex
    }
  }

  const inCode = (index: number): boolean => codeRanges.some(([start, end]) => index >= start && index < end)
  const stacks: Record<'[' | '(', number[]> = { '[': [], '(': [] }

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if ((char !== '[' && char !== ']' && char !== '(' && char !== ')') || inCode(index)) {
      continue
    }
    if (char === '[' || char === '(') {
      stacks[char].push(index)
      continue
    }
    const open = stacks[char === ']' ? '[' : '('].pop()
    if (open !== undefined) {
      spans.push({ open, close: index, length: 1 })
    }
  }

  return spans
}

/**
 * Whether cutting at `index` (keeping `text.slice(0, index)`) would split a matched span, including
 * a cut that lands inside a multi-backtick closing run.
 */
const splitsSpan = (spans: readonly Span[], index: number): boolean =>
  spans.some((span) => span.open < index && index < span.close + span.length)

/** Drop the characters at the given UTF-16 indexes. Only ASCII delimiters are dropped, so pairs survive. */
const dropIndexes = (text: string, dropped: ReadonlySet<number>): string =>
  text
    .split('')
    .filter((_, index) => !dropped.has(index))
    .join('')

/**
 * Shorten a highlight so it fits in `maxLength` characters, for the rare case where a model keeps
 * writing an overlong bullet. Characters are counted as Unicode code points, the unit the release
 * note schema (and JSON Schema `maxLength`) counts. The result is deterministic, so the same input
 * always produces the same note.
 *
 * Rules, in order of preference:
 * 1. Cut at the last clause break (`; `, ` — `, `: `, `, `) that fits and keeps at least half of
 *    the limit, so the bullet ends on a complete clause.
 * 2. Otherwise cut at the last word boundary that fits.
 * 3. Otherwise make a hard cut.
 *
 * A cut never splits a code span, a `[`/`]` pair, or a `(`/`)` pair, and never splits a surrogate
 * pair. When no such cut fits at all (for example a highlight that opens with one long code span),
 * the text is cut at the limit and the openers the cut left without a partner are dropped. Trailing
 * punctuation and spaces are trimmed and the result ends with a period. Text that already fits is
 * returned unchanged.
 *
 * @example
 * shortenHighlight('Imports are faster, caching is smarter, and the CLI is new.', 45)
 * // 'Imports are faster, caching is smarter.'
 */
export const shortenHighlight = (text: string, maxLength: number): string => {
  if (!Number.isInteger(maxLength) || maxLength < 1) {
    throw new RangeError(`maxLength must be a positive integer, received ${String(maxLength)}.`)
  }
  const codePoints = Array.from(text)
  if (codePoints.length <= maxLength) {
    return text
  }

  // Leave room for the closing period. `budget` is a UTF-16 index, so the string methods below can
  // use it directly, and it always lands on a code point boundary.
  const budget = codePoints.slice(0, maxLength - 1).join('').length
  const minimumKept = Math.ceil((maxLength - 1) / 2)
  const spans = findSpans(text)
  const fits = (index: number): boolean =>
    index > 0 &&
    index <= budget &&
    !splitsSpan(spans, index) &&
    !(index < text.length && isHighSurrogate(text.charCodeAt(index - 1)))

  const finish = (cut: string): string => `${cut.replace(TRAILING_PUNCTUATION, '')}.`
  const usable = (result: string): boolean => result.length > 1

  // 1. The last clause break that fits. A break very early in the sentence would throw away most
  //    of the highlight, so it only wins when the result keeps at least half of the limit.
  let clauseCut = -1
  for (const separator of CLAUSE_BREAKS) {
    for (let index = text.lastIndexOf(separator, budget); index > 0; index = text.lastIndexOf(separator, index - 1)) {
      if (fits(index)) {
        clauseCut = Math.max(clauseCut, index)
        break
      }
    }
  }
  if (clauseCut > 0) {
    const result = finish(text.slice(0, clauseCut))
    if (usable(result) && Array.from(result).length - 1 >= minimumKept) {
      return result
    }
  }

  // 2. The last word boundary that fits.
  for (let index = Math.min(budget, text.length - 1); index > 0; index--) {
    if (text[index] === ' ' && fits(index)) {
      const result = finish(text.slice(0, index))
      if (usable(result)) {
        return result
      }
    }
  }

  // 3. A hard cut at the last position that fits.
  for (let index = budget; index > 0; index--) {
    if (fits(index)) {
      const result = finish(text.slice(0, index))
      if (usable(result)) {
        return result
      }
    }
  }

  // Nothing fits without splitting a span, so cut at the limit anyway and drop the openers the cut
  // separated from their closers, rather than leave broken Markdown behind.
  const dropped = new Set<number>()
  for (const span of spans) {
    if (splitsSpan([span], budget)) {
      for (let offset = 0; offset < span.length; offset++) {
        dropped.add(span.open + offset)
      }
    }
  }
  const kept = dropIndexes(text.slice(0, budget), dropped)

  // Text that sat inside a code span the cut opened up is plain text now, so any bracket in it
  // that lost its partner would render as stray Markdown. Drop those too.
  const keptSpans = findSpans(kept)
  const strayBrackets = new Set<number>()
  for (let index = 0; index < kept.length; index++) {
    const char = kept[index]
    const isBracket = char === '[' || char === ']' || char === '(' || char === ')'
    // Brackets inside a code span that survived the cut are code, not Markdown, so they stay.
    const inCodeSpan = keptSpans.some((span) => kept[span.open] === '`' && span.open < index && index < span.close)
    const paired = keptSpans.some((span) => span.open === index || span.close === index)
    if (isBracket && !inCodeSpan && !paired) {
      strayBrackets.add(index)
    }
  }
  return finish(dropIndexes(kept, strayBrackets))
}
