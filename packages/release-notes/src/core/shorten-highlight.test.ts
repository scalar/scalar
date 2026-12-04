import { describe, expect, it } from 'vitest'

import { shortenHighlight } from './shorten-highlight'

/** Count backticks, so a test can check that no code span was left open. */
const countBackticks = (text: string): number => text.split('`').length - 1

/** Whether a shortened highlight kept at least half of the limit, so it still says something. */
const keepsHalf = (result: string, maxLength: number): boolean =>
  Array.from(result).length - 1 >= Math.ceil((maxLength - 1) / 2)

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
  })

  it('unwraps a long link to its label rather than keep only the first words', () => {
    const result = shortenHighlight(
      'See the [migration guide for every framework](https://example.com/guide) for details',
      40,
    )

    expect(result).toBe('See the migration guide for every.')
    expect(keepsHalf(result, 40)).toBe(true)
  })

  it('never cuts inside bold or strikethrough', () => {
    expect(
      shortenHighlight('Adds **much faster cold starts** for every serverless function you deploy today', 40),
    ).toBe('Adds **much faster cold starts** for.')
    expect(shortenHighlight('Fixes ~~old~~ new **bold claim that runs very long and keeps going on**', 30)).toBe(
      'Fixes ~~old~~ new.',
    )
  })

  it('pairs single-marker emphasis only around whole words', () => {
    expect(shortenHighlight('Adds *much faster cold starts* for every serverless function you deploy today', 40)).toBe(
      'Adds *much faster cold starts* for.',
    )
    expect(shortenHighlight('Adds _really very long italic text that goes on_ and more', 30)).toBe(
      'Adds really very long italic.',
    )
    // Underscores inside names and asterisks in globs are plain text, so they do not block a cut.
    expect(
      shortenHighlight('Renames snake_case_option and my_other_option across the whole configuration file', 40),
    ).toBe('Renames snake_case_option and.')
    expect(shortenHighlight('Matches *.yaml and *.json files in every folder of the workspace you pick', 40)).toBe(
      'Matches *.yaml and *.json files in.',
    )
  })

  it('keeps at least half of the limit in every shortened result', () => {
    const cases: Array<[string, number]> = [
      ['See the [migration guide for every framework](https://example.com/guide) for details', 40],
      ['Works with ``code with ` backtick`` and continues for a long while after', 30],
      ['Adds **much faster cold starts** for every serverless function you deploy', 30],
      ['Adds _really very long italic text that goes on_ and more', 30],
      [`(see \`a[i]\` ${'z'.repeat(60)})`, 30],
      [`\`${'a'.repeat(100)}\` is now faster`, 40],
      ['Faster imports, smarter caching, and a brand new command line interface', 30],
    ]

    for (const [text, maxLength] of cases) {
      const result = shortenHighlight(text, maxLength)
      expect(Array.from(result).length).toBeLessThanOrEqual(maxLength)
      expect(keepsHalf(result, maxLength), result).toBe(true)
    }
  })

  it('unwraps bold text that would otherwise leave too little behind', () => {
    const result = shortenHighlight('Adds **much faster cold starts** for every serverless function you deploy', 30)

    expect(result).toBe('Adds much faster cold starts.')
    expect(keepsHalf(result, 30)).toBe(true)
  })

  it('never splits a grapheme cluster such as a flag', () => {
    expect(shortenHighlight(`Flags ${'🇺🇸'.repeat(30)}`, 20)).toBe(`Flags ${'🇺🇸'.repeat(6)}.`)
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
    expect(shortenHighlight('Works ``code with ` backtick`` and continues for a long while after', 40)).toBe(
      'Works ``code with ` backtick`` and.',
    )
  })

  it('closes a code span the last-resort cut opens, rather than leave it open', () => {
    const result = shortenHighlight('Works with ``code with ` backtick`` and continues for a long while after', 30)

    expect(result).toBe('Works with ``code with``.')
    expect(keepsHalf(result, 30)).toBe(true)
  })

  it('unwraps plain code that would otherwise leave too little behind', () => {
    const result = shortenHighlight('Runs `pnpm build packages and then everything else in a long command` first', 40)

    expect(result).toBe('Runs pnpm build packages and then.')
    expect(countBackticks(result)).toBe(0)
  })

  it('keeps code with Markdown or HTML characters inside a code span', () => {
    const result = shortenHighlight(
      '`<Suspense fallback={...} with a very long prop list that goes on>` boundaries now stream in every renderer',
      60,
    )

    expect(result).toBe('`<Suspense fallback={...} with a very long prop list that`.')
    expect(shortenHighlight('Matches `src/**/*.ts and many other long glob patterns across packages` today', 40)).toBe(
      'Matches `src/**/*.ts and many other`.',
    )
  })

  it('keeps whole emoji when cutting at a word boundary', () => {
    const result = shortenHighlight('Launch 🚀 day brings faster builds for every single workspace you have', 30)

    expect(result).toBe('Launch 🚀 day brings faster.')
    expect(hasLoneSurrogate(result)).toBe(false)
  })

  it('never cuts inside the closing run of a double-backtick code span', () => {
    const result = shortenHighlight(`Use\`\`a\`bcdef\`\`${'x'.repeat(38)}`, 14)

    expect(result).toBe('Use``a`bcde``.')
  })

  it('keeps brackets as code when it closes a cut-open code span', () => {
    const result = shortenHighlight(`\`${'a'.repeat(10)} [b ${'c'.repeat(60)}\``, 30)

    expect(result).toBe(`\`${'a'.repeat(10)} [b ${'c'.repeat(13)}\`.`)
  })

  it('drops brackets left stray when it cuts open a parenthesis', () => {
    expect(shortenHighlight(`(see \`a[i]\` ${'z'.repeat(60)})`, 30)).toBe(`see \`a[i]\` ${'z'.repeat(17)}.`)
  })

  it('keeps code spans, and the brackets inside them, when it unwraps a link', () => {
    const result = shortenHighlight(`[Use \`arr[0]\` and \`fn(x)\` for ${'y'.repeat(60)}](https://example.com)`, 40)

    expect(result).toBe('Use `arr[0]` and `fn(x)` for.')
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
