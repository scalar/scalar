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

/**
 * The indexes where a cut keeps whole user-perceived characters, so a ZWJ emoji, a flag or an
 * accent written as a combining mark is never split. This also keeps surrogate pairs whole.
 */
const findGraphemeBoundaries = (text: string): Set<number> => {
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  return new Set([...Array.from(segmenter.segment(text), (segment) => segment.index), text.length])
}

/** End a cut with a single period, after trimming what would look odd right before it. */
const finish = (cut: string): string => `${cut.replace(TRAILING_PUNCTUATION, '')}.`

/** The UTF-16 index after the first `count` code points, so slicing there never splits a pair. */
const codePointIndex = (text: string, count: number): number => Array.from(text).slice(0, count).join('').length

/**
 * Pair the Markdown delimiters across the whole text. Code spans follow the CommonMark rule: a run
 * of backticks closes at the next run of the same length, so a double-backtick span may hold a
 * single backtick. Square brackets, parentheses and emphasis (`**`, `__`, `~~`, and `*` or `_`
 * around whole words) pair up outside code spans. A delimiter that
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

  // Bold and strikethrough markers pair with the next marker of the same kind, like code runs.
  const pendingEmphasis = new Map<string, number>()
  for (const match of text.matchAll(/\*\*|__|~~/g)) {
    if (inCode(match.index)) {
      continue
    }
    const open = pendingEmphasis.get(match[0])
    if (open === undefined) {
      pendingEmphasis.set(match[0], match.index)
    } else {
      spans.push({ open, close: match.index, length: 2 })
      pendingEmphasis.delete(match[0])
    }
  }

  // Single `*` and `_` count as emphasis only when they wrap whole words, the way CommonMark reads
  // them, so the `_` in snake_case names and the `*` in globs stay plain text.
  for (const match of text.matchAll(/(?<![\p{L}\p{N}*_])([*_])(?![\s*_])[^*_]*?[^\s*_]\1(?![\p{L}\p{N}*_])/gu)) {
    if (!inCode(match.index)) {
      spans.push({ open: match.index, close: match.index + match[0].length - 1, length: 1 })
    }
  }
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

/** Code span contents that read the same as plain text, with nothing Markdown or HTML would parse. */
const PLAIN_CODE = /^[^*_[\]()<>~\\`#|!&]*$/

/**
 * Replace Markdown that a cut cannot keep with its text: a link with its label, bold or
 * strikethrough with the words inside, and (when `code` is set) a plain code span with its contents.
 * Used only when every balanced cut would throw away most of the highlight, because plain words
 * read better than a bullet that stops after its first word. Code spans go last, since they often
 * name the thing the highlight is about.
 */
const unwrapMarkdown = (text: string, options: { code: boolean }): string => {
  const spans = findSpans(text)
  const dropped = new Set<number>()
  const dropRange = (from: number, to: number): void => {
    for (let index = from; index < to; index++) {
      dropped.add(index)
    }
  }

  for (const span of spans) {
    const opener = text[span.open]
    if (opener === '[') {
      // A link is a bracket pair followed straight away by a parenthesis pair holding the URL.
      const target = spans.find((other) => text[other.open] === '(' && other.open === span.close + 1)
      if (target) {
        dropRange(span.open, span.open + 1)
        dropRange(span.close, target.close + 1)
      }
    } else if (opener === '`') {
      // Only plain code is unwrapped. Code that holds Markdown or HTML characters (a `<Tag>`, a
      // `**/*.ts` glob) would turn into live markup as plain text, so it stays a code span and the
      // last-resort cut keeps it closed instead.
      if (options.code && PLAIN_CODE.test(text.slice(span.open + span.length, span.close))) {
        dropRange(span.open, span.open + span.length)
        dropRange(span.close, span.close + span.length)
      }
    } else if (opener !== '(') {
      dropRange(span.open, span.open + span.length)
      dropRange(span.close, span.close + span.length)
    }
  }

  return dropIndexes(text, dropped)
}

/**
 * Try the balanced cuts in order of preference. Each one must keep at least half of the limit, so a
 * highlight never shrinks to its first word or two. Returns `null` when none does.
 */
const cutBalanced = (text: string, maxLength: number): string | null => {
  // Leave room for the closing period.
  const budget = codePointIndex(text, maxLength - 1)
  const minimumKept = Math.ceil((maxLength - 1) / 2)
  const spans = findSpans(text)
  const boundaries = findGraphemeBoundaries(text)
  const fits = (index: number): boolean =>
    index > 0 && index <= budget && boundaries.has(index) && !splitsSpan(spans, index)
  const keepsEnough = (result: string): boolean => result.length > 1 && Array.from(result).length - 1 >= minimumKept

  // 1. The last clause break that fits, so the bullet ends on a complete clause.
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
    if (keepsEnough(result)) {
      return result
    }
  }

  // 2. The last word boundary that fits.
  for (let index = Math.min(budget, text.length - 1); index > 0; index--) {
    if (text[index] === ' ' && fits(index)) {
      const result = finish(text.slice(0, index))
      return keepsEnough(result) ? result : null
    }
  }

  // 3. A hard cut at the last position that fits.
  for (let index = budget; index > 0; index--) {
    if (fits(index)) {
      const result = finish(text.slice(0, index))
      return keepsEnough(result) ? result : null
    }
  }

  return null
}

/**
 * The cut of last resort, for text where no balanced cut keeps enough even after unwrapping, for
 * example a long parenthetical or a long code span that opens the sentence. Cut at the last word
 * boundary that keeps half of the limit (or at the limit). A code span the cut opens is closed
 * again; other openers the cut separated from their closers are dropped, along with any bracket
 * left without a partner, rather than leave broken Markdown behind.
 */
const cutAnyway = (text: string, maxLength: number): string => {
  const budget = codePointIndex(text, maxLength - 1)
  const minimumKept = codePointIndex(text, Math.ceil((maxLength - 1) / 2))
  const boundaries = findGraphemeBoundaries(text)
  // The last word boundary at or before `limit` that keeps half of the limit, or `limit` itself.
  const pickCut = (limit: number): number => {
    const spaceCut = text.lastIndexOf(' ', limit)
    return spaceCut >= minimumKept ? spaceCut : limit
  }
  let cut = pickCut(budget)
  const spans = findSpans(text)

  // A code span the cut opens up is closed again with its own fence, so its contents stay code
  // rather than turning into live Markdown. That needs room for the fence, so pick the cut again
  // with less room, or cut before the span when there is no room for any of its contents.
  let fence = ''
  const openCode = spans.find((span) => text[span.open] === '`' && splitsSpan([span], cut))
  if (openCode && budget - openCode.length > openCode.open + openCode.length) {
    cut = pickCut(budget - openCode.length)
    if (cut <= openCode.open + openCode.length) {
      cut = budget - openCode.length
    }
    // Snap to a whole character first, so the trim below sees what will actually be kept.
    while (cut > 0 && !boundaries.has(cut)) {
      cut--
    }
    // A backtick or space right before the added fence would merge with it or pad the code.
    while (cut > openCode.open + openCode.length && /[\s`]/.test(text[cut - 1] ?? '')) {
      cut--
    }
    if (cut <= openCode.open + openCode.length) {
      cut = openCode.open
    }
    fence = splitsSpan([openCode], cut) ? '`'.repeat(openCode.length) : ''
  } else if (openCode && openCode.open > 0) {
    cut = openCode.open
  }
  while (cut > 0 && !boundaries.has(cut)) {
    cut--
  }

  const dropped = new Set<number>()
  for (const span of spans) {
    if (fence && span === openCode) {
      continue
    }
    if (splitsSpan([span], cut)) {
      for (let offset = 0; offset < span.length; offset++) {
        dropped.add(span.open + offset)
      }
    }
  }
  const kept = dropIndexes(text.slice(0, cut), dropped) + fence

  // Text that sat inside a code span that could not be kept is plain text now, so any bracket in it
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

/**
 * Shorten a highlight so it fits in `maxLength` characters, for the rare case where a model keeps
 * writing an overlong bullet. Characters are counted as Unicode code points, the unit the release
 * note schema (and JSON Schema `maxLength`) counts. The result is deterministic, so the same input
 * always produces the same note.
 *
 * Rules, in order of preference:
 * 1. Cut at the last clause break (`; `, ` — `, `: `, `, `) that fits, so the bullet ends on a
 *    complete clause.
 * 2. Otherwise cut at the last word boundary that fits.
 * 3. Otherwise make a hard cut.
 *
 * Every cut must keep at least half of the limit. A cut never splits a code span, a link, a
 * `[`/`]` or `(`/`)` pair, or `**`, `__`, `~~`, `*` or `_` emphasis, and never splits a user-perceived
 * character such as an emoji. A delimiter that is never closed is plain text. When no such cut
 * keeps enough (for example a long link early in the sentence), links and emphasis are replaced
 * with their text and the rules run again, and then the same for plain code spans. Code that holds
 * Markdown or HTML characters always stays code. If even that fails, the text is cut anyway: a code
 * span the cut opens is closed again, and other delimiters the cut left open are dropped. Trailing
 * punctuation and spaces are trimmed and the result ends with a period. Text that already fits is returned unchanged.
 *
 * @example
 * shortenHighlight('Imports are faster, caching is smarter, and the CLI is new.', 45)
 * // 'Imports are faster, caching is smarter.'
 */
export const shortenHighlight = (text: string, maxLength: number): string => {
  if (!Number.isInteger(maxLength) || maxLength < 1) {
    throw new RangeError(`maxLength must be a positive integer, received ${String(maxLength)}.`)
  }
  if (Array.from(text).length <= maxLength) {
    return text
  }

  const balanced = cutBalanced(text, maxLength)
  if (balanced !== null) {
    return balanced
  }

  let unwrapped = text
  for (const code of [false, true]) {
    unwrapped = unwrapMarkdown(unwrapped, { code })
    if (Array.from(unwrapped).length <= maxLength) {
      return unwrapped
    }
    const result = cutBalanced(unwrapped, maxLength)
    if (result !== null) {
      return result
    }
  }
  return cutAnyway(unwrapped, maxLength)
}
