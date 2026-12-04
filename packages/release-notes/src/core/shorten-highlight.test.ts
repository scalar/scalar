import { describe, expect, it } from 'vitest'

import { shortenHighlight } from './shorten-highlight'

/** Count backticks, so a test can check that no code span was left open. */
const countBackticks = (text: string): number => text.split('`').length - 1

/** Whether the text holds half of a surrogate pair, which renders as a replacement character. */
const hasLoneSurrogate = (text: string): boolean =>
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(text)

describe('shorten-highlight', () => {
  it('returns text that already fits unchanged', () => {
    expect(shortenHighlight('Added a clearer import flow', 280)).toBe('Added a clearer import flow')
    expect(shortenHighlight('x'.repeat(40), 40)).toBe('x'.repeat(40))
  })

  it('shortens the highlight that failed a consumer release', () => {
    const highlight =
      'Credential masking is now applied in C#, Dart, Java, Kotlin, PHP, Ruby, and Swift SDKs: base URLs with `user:pass@` userinfo are redacted in logs, errors, and debug dumps while leaving actual requests unchanged.'

    const result = shortenHighlight(highlight, 100)

    expect(result).toBe('Credential masking is now applied in C#, Dart, Java, Kotlin, PHP, Ruby, and Swift SDKs.')
    expect(result.length).toBeLessThanOrEqual(100)
  })

  it('cuts at the last clause break that fits', () => {
    expect(shortenHighlight('Imports are faster, caching is smarter, and the CLI is new.', 45)).toBe(
      'Imports are faster, caching is smarter.',
    )
    expect(shortenHighlight('Adds retries to every request; keeps the old timeout behaviour as is', 50)).toBe(
      'Adds retries to every request.',
    )
    expect(shortenHighlight('Requests retry on failure — the timeout stays exactly as it was before', 50)).toBe(
      'Requests retry on failure.',
    )
  })

  it('falls back to a word boundary when no clause break keeps enough of the text', () => {
    expect(shortenHighlight('Faster imports, smarter caching, and a brand new command line interface', 30)).toBe(
      'Faster imports, smarter.',
    )
  })

  it('makes a hard cut when there is no break at all', () => {
    const result = shortenHighlight('x'.repeat(100), 40)

    expect(result).toBe(`${'x'.repeat(39)}.`)
  })

  it('never cuts inside a code span', () => {
    const result = shortenHighlight('Use `a, b` and `c; d` everywhere in the configuration file today', 40)

    expect(result).toBe('Use `a, b` and `c; d` everywhere in the.')
    expect(countBackticks(result) % 2).toBe(0)
  })

  it('drops an unclosed backtick when a code span is longer than the limit', () => {
    const result = shortenHighlight(`\`${'a'.repeat(100)}\` is now faster`, 40)

    expect(countBackticks(result)).toBe(0)
    expect(result.length).toBeLessThanOrEqual(40)
    expect(result.endsWith('.')).toBe(true)
  })

  it('never cuts inside a link', () => {
    expect(
      shortenHighlight('Read the [guide](https://example.com/a,b) and then upgrade every single project you own', 50),
    ).toBe('Read the [guide](https://example.com/a,b) and.')
    expect(
      shortenHighlight('See the [migration guide for every framework](https://example.com/guide) for details', 40),
    ).toBe('See the.')
  })

  it('counts emoji as one character each, the way the schema does', () => {
    const highlight = `${'a'.repeat(38)}🚀🚀`

    expect(highlight.length).toBe(42)
    expect(shortenHighlight(highlight, 40)).toBe(highlight)
  })

  it('never splits a surrogate pair', () => {
    const result = shortenHighlight(`${'a'.repeat(18)}🚀🚀🚀`, 20)

    expect(result).toBe(`${'a'.repeat(18)}🚀.`)
    expect(hasLoneSurrogate(result)).toBe(false)
  })

  it('treats delimiters that are never closed as literal text', () => {
    expect(shortenHighlight('Don`t break the build when a config file is missing from the workspace root', 50)).toBe(
      'Don`t break the build when a config file is.',
    )
    expect(shortenHighlight('Adds support for OpenAPI 3.1 (and 3.2 drafts across every single tool we ship', 50)).toBe(
      'Adds support for OpenAPI 3.1 (and 3.2 drafts.',
    )
    expect(shortenHighlight('Uses [one bracket and then continues on and on with more words', 40)).toBe(
      'Uses [one bracket and then continues on.',
    )
  })

  it('keeps a double-backtick code span that holds a single backtick in one piece', () => {
    expect(shortenHighlight('Works with ``code with ` backtick`` and continues for a long while after', 30)).toBe(
      'Works with.',
    )
  })

  it('keeps whole emoji when cutting at a word boundary', () => {
    const result = shortenHighlight('Launch 🚀 day brings faster builds for every single workspace you have', 30)

    expect(result).toBe('Launch 🚀 day brings faster.')
    expect(hasLoneSurrogate(result)).toBe(false)
  })

  it('never cuts inside the closing run of a double-backtick code span', () => {
    const result = shortenHighlight(`Use\`\`a\`bcdef\`\`${'x'.repeat(38)}`, 14)

    expect(result).toBe('Use.')
  })

  it('drops brackets left stray when a code span is cut open', () => {
    const result = shortenHighlight(`\`${'a'.repeat(10)} [b ${'c'.repeat(60)}\``, 30)

    expect(result).toBe(`${'a'.repeat(10)} b ${'c'.repeat(14)}.`)
  })

  it('keeps brackets inside a code span that survives a cut-open link', () => {
    const result = shortenHighlight(`[Use \`arr[0]\` and \`fn(x)\` for ${'y'.repeat(60)}](https://example.com)`, 40)

    expect(result).toBe(`Use \`arr[0]\` and \`fn(x)\` for ${'y'.repeat(9)}.`)
  })

  it('does not leave a literal opening bracket right before the period', () => {
    expect(shortenHighlight('Adds a new ( option and continues on for a while', 15)).toBe('Adds a new.')
  })

  it('trims trailing punctuation and ends with a single period', () => {
    expect(shortenHighlight('Faster imports... and a whole lot of other improvements to the CLI', 20)).toBe(
      'Faster imports.',
    )
  })

  it('refuses a limit that is not a positive integer', () => {
    expect(() => shortenHighlight('text', 0)).toThrow(RangeError)
    expect(() => shortenHighlight('text', 2.5)).toThrow(RangeError)
  })
})
