/**
 * `@scalar/code-highlight` compatibility.
 *
 * Two things are checked here. First, the four assertions that
 * `packages/code-highlight/src/code/highlight.test.ts` makes today, ported
 * verbatim (renamed to drop the `should` prefix this repo does not use) —
 * a drop-in has to pass the tests the thing it replaces passes.
 * Second, a differential run against what the lowlight pipeline rendered for
 * the shared sample corpus, because "it compiles and the four tests pass" is
 * not the same as "the page looks the same". That package is no longer used
 * and is due to be removed, so its output is frozen in `test/reference.json`
 * rather than imported; see `test/reference.ts` for what that means when a
 * sample changes.
 *
 * What parity means, precisely:
 *
 * - the text a reader sees is byte-identical after entity decoding
 * - the `<pre><code class="…">` envelope is byte-identical
 * - line elements line up one for one, with the same text on each
 *
 * What parity deliberately does *not* mean: the same spans. Our scope
 * vocabulary is not highlight.js's, and matching its token boundaries exactly
 * would mean reimplementing its grammars. Colour differences are reported by
 * `pnpm compat:report` and held to a floor rather than asserted exactly.
 */
import { describe, expect, it, vi } from 'vitest'

import '../all'

import { colorAgreement } from '../../test/colors'
import { textFromHtml } from '../../test/html'
import {
  REFERENCE_LANGUAGES,
  REFERENCE_STANDARD_LANGUAGES,
  referenceEdgeCase,
  referenceSample,
} from '../../test/reference'
import { samples } from '../../test/samples'
import { STYLED_CLASSES } from '../../test/styled'
import { hljsClass } from './hljs'
import { createLineHighlighter, syntaxHighlight, syntaxHighlightLines } from './index'
import { standardLanguages, unsupportedLanguages } from './languages'

// --- helpers ---------------------------------------------------------------

/** The `<code …>` opening tag, which carries the classes and the gutter vars. */
const envelope = (html: string): string => {
  return html.match(/<code[^>]*>/)?.[0] ?? ''
}

/** Text content of each `<span class="line">`, in order. */
const lineTexts = (html: string): string[] => {
  return [...html.matchAll(/<span class="line">(.*?)\n<\/span>/gs)].map((m) => textFromHtml(m[1]!))
}

/** Every distinct token class in the output. */
const classesOf = (html: string): Set<string> => {
  return new Set([...html.matchAll(/<span class="(hljs-[^"]*)">/g)].map((m) => m[1]!))
}

describe('createLineHighlighter', () => {
  it.each(['*/\na { color: red }', ''])('renders a long CSS comment a slice at a time with ending %j', (ending) => {
    const options = { lang: 'css' }
    const code = `/*\n${'comment line\n'.repeat(15_000)}${ending}`
    const highlighter = createLineHighlighter(code, options)
    const expected = syntaxHighlightLines(code, options)
    const limit = 4096

    expect(highlighter.advance(limit)).toBe(limit)
    const completedLines = code.slice(0, limit).split('\n').length - 1
    expect(highlighter.lines).toEqual(expected.slice(0, completedLines))

    expect(highlighter.advance(2 * limit)).toBe(2 * limit)
    expect(highlighter.advance(code.length)).toBe(code.length)
    expect(highlighter.lines).toEqual(expected)
  })

  it('resumes a large embedded stylesheet without changing its highlighting', () => {
    const options = { lang: 'html' }
    const code = `<style>\n${'a { color: red }\n'.repeat(1000)}</style>\n<p>Done</p>`
    const highlighter = createLineHighlighter(code, options)
    const first = highlighter.advance(4096)
    expect(first).toBeGreaterThanOrEqual(4096)
    expect(first).toBeLessThan(4200)
    expect(highlighter.lines.length).toBeLessThan(500)
    expect(highlighter.advance(code.length)).toBe(code.length)
    expect(highlighter.lines).toEqual(syntaxHighlightLines(code, options))
  })

  it.each([
    ['html', '<style>\n/* comment\ncontinues */\na { color: red }\n</style>\n<p>&amp;</p>\n'],
    ['javascript', 'const a = `key=secret\nmultiline ${name}`;\nconst b = 42\n'],
    ['unknown', 'a < b\nkey=secret\n\n'],
    ['unknown', ''],
  ])('matches a single %s scan when advancing one character at a time', (lang, code) => {
    const options = { lang, maskCredentials: 'key=secret' }
    const onToken = vi.fn()
    const onWholeToken = vi.fn()
    const highlighter = createLineHighlighter(code, options, onToken)
    const second = createLineHighlighter(code, options)
    for (let offset = 1; offset <= code.length; offset++) {
      highlighter.advance(offset)
      second.advance(offset)
    }
    expect(highlighter.advance(code.length)).toBe(code.length)
    expect(highlighter.lines).toEqual(syntaxHighlightLines(code, options))
    expect(second.lines).toEqual(highlighter.lines)
    createLineHighlighter(code, options, onWholeToken).advance(code.length)
    expect(onToken.mock.calls).toEqual(onWholeToken.mock.calls)
  })
})

// --- the tests @scalar/code-highlight ships today --------------------------

describe('syntaxHighlight — ported from @scalar/code-highlight', () => {
  const defaultOptions = { lang: 'javascript' }

  const codeExample = `
    fetch('https://galaxy.scalar.com/planets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })
  `

  it('returns highlighted HTML for a given code string', () => {
    const result = syntaxHighlight(codeExample, defaultOptions)
    expect(result).toContain('class="hljs language-javascript"')
  })

  it('masks credentials in the code string', () => {
    const codeWithCredentials = `
      fetch('https://galaxy.scalar.com/planets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer secret'
        }
      })
    `

    const result = syntaxHighlight(codeWithCredentials, {
      ...defaultOptions,
      maskCredentials: ['secret'],
    })

    expect(result).toContain('<span class="credential"><span class="credential-value">secret</span></span>')
  })

  it('wraps lines when the option is enabled', () => {
    const result = syntaxHighlight(codeExample, {
      ...defaultOptions,
      lineNumbers: true,
    })
    expect(result).toContain('class="line"')
  })

  it('masks credentials containing special characters', () => {
    const result = syntaxHighlight(`\n      const secret = '(secret';\n    `, {
      ...defaultOptions,
      maskCredentials: ['(secret'],
    })

    expect(result).toContain('<span class="credential"><span class="credential-value">(secret</span></span>')
  })
})

// --- differential parity against the lowlight pipeline ---------------------

/** Sample corpus keyed by the language name a caller would pass. */
const corpus: [string, string][] = Object.entries(samples)

describe('parity with the lowlight pipeline', () => {
  for (const [lang, code] of corpus) {
    describe(lang, () => {
      const reference = referenceSample(lang, code)
      const before = reference.html
      const after = syntaxHighlight(code, { lang })

      it('renders the same text', () => {
        expect(textFromHtml(after)).toBe(textFromHtml(before))
      })

      it('renders the same <code> envelope', () => {
        expect(envelope(after)).toBe(envelope(before))
      })

      it('renders the same lines, with the same gutter variables', () => {
        const afterLines = syntaxHighlight(code, { lang, lineNumbers: true })

        expect(envelope(afterLines)).toBe(reference.lineEnvelope)
        expect(lineTexts(afterLines)).toEqual(reference.lineTexts)
      })

      it('only emits classes highlight.js also emits', () => {
        // Every class we produce has to be one `code.css` already styles,
        // otherwise a token silently loses its colour after the swap.
        const known = new Set(Object.values(classesOf(before)))
        const styled = new Set([...known, ...STYLED_CLASSES])

        const unexpected = [...classesOf(after)].filter((c) => !styled.has(c))
        expect(unexpected, `unstyled classes: ${unexpected.join(', ')}`).toEqual([])
      })
    })
  }
})

// --- edge cases the corpus does not reach ----------------------------------

describe('parity on edge cases', () => {
  const cases: [string, string, string][] = [
    ['empty string', 'json', ''],
    ['no trailing newline', 'json', '{"a": 1}'],
    ['trailing newline', 'json', '{"a": 1}\n'],
    ['blank lines in the middle', 'javascript', 'const a = 1;\n\n\nconst b = 2;\n'],
    ['only newlines', 'javascript', '\n\n\n'],
    ['html entities in source', 'javascript', 'const t = a < b && c > d;\n'],
    ['crlf line endings', 'javascript', 'const a = 1;\r\nconst b = 2;\r\n'],
    ['unicode', 'python', 'name = "héllo 🌍"\n'],
    ['tabs', 'go', 'func main() {\n\tprintln("hi")\n}\n'],
    ['unknown language', 'brainfuck', '+[----->+++<]>+.\n'],
    // `plaintext`, not `ruby`: this case exists to exercise the path where the
    // reference pipeline knows the language and we return no grammar, and we
    // now ship a grammar for every language the vendored reference registers
    // except this one. It is distinct from the `brainfuck` case above, which
    // is unknown to *both* pipelines.
    ['language with no grammar of ours', 'plaintext', 'just some text\n'],
    ['shared grammar', 'ruby', 'puts "hello"\n'],
    ['aliased language', 'py', 'x = 1\n'],
    ['aliased language via lowlight table', 'node', 'const a = 1;\n'],
  ]

  for (const [name, lang, code] of cases) {
    const reference = referenceEdgeCase(name, code)

    it(`${name}: same text`, () => {
      expect(textFromHtml(syntaxHighlight(code, { lang }))).toBe(textFromHtml(reference.html))
    })

    it(`${name}: same envelope and lines`, () => {
      const after = syntaxHighlight(code, { lang, lineNumbers: true })

      expect(envelope(after)).toBe(reference.lineEnvelope)
      expect(lineTexts(after)).toEqual(reference.lineTexts)
    })
  }

  it('does not let a language name break out of the class attribute', () => {
    // `lang` is the info string of a fenced block, so in a docs pipeline it
    // comes from the document being rendered rather than from the caller.
    const html = syntaxHighlight('const a = 1\n', {
      lang: '"><img src=x onerror=alert(1)>',
    })
    expect(html).not.toMatch(/<img/)
    expect(envelope(html)).toMatch(/^<code class="[^"]*">$/)
  })
})

// --- colour drift ----------------------------------------------------------

describe('colour agreement with code.css', () => {
  /**
   * Not a parity claim — a ratchet.
   *
   * The two highlighters disagree about plenty, and some of that is
   * deliberate: we scope f-string interiors as code rather than string, and
   * docstrings as comments rather than strings. What this guards is that a
   * grammar change or a remapped scope cannot quietly make a swap look worse
   * than it does today. `pnpm compat:report --detail` prints the
   * breakdown behind the number.
   */
  /**
   * The corpus this is measured over grew from 13 samples to 26, and then to
   * 41 when the last fifteen grammars got samples of their own, so the single
   * overall number is not comparable across those changes. It is split rather
   * than re-based wholesale, which keeps each earlier guarantee exact:
   * `ORIGINAL_FLOOR` ratchets the thirteen languages that shipped first,
   * `PREVIOUS_FLOOR` ratchets the twenty-six that existed before the third
   * round, and `FLOOR` ratchets the whole corpus at the level the newest
   * grammars actually reach.
   *
   * The new languages score lower mostly for a deliberate reason: this
   * library scopes brackets, commas and operators, and highlight.js does
   * not, so `hljs-punctuation` shows up in "classes only after" on nearly
   * every new row of `pnpm compat:report`. The third batch averages 67.9%
   * against 71.3% for the corpus before it, and the two lowest rows are the
   * same story rather than a mapping bug: on `http` (35.7%) highlight.js
   * leaves header values, `#` comments and status numbers unstyled, and on
   * `clojure` (51.5%) it reads `:require` and friends as symbols where this
   * library scopes them as properties.
   *
   * A language the reference pipeline cannot highlight is excluded from both.
   * Its "before" is uniformly unstyled, so agreement measures the share of
   * the sample *we* leave unscoped — the ratchet runs backwards, and the
   * cheapest way to satisfy it is to delete scopes from that grammar.
   * `mojo` is the only such language: highlight.js has no mojo grammar.
   */
  const FLOOR = 0.68
  const PREVIOUS_FLOOR = 0.7
  const ORIGINAL_FLOOR = 0.8

  /** Languages with no reference grammar, and so nothing to differ against. */
  const hasReference = (lang: string): boolean => REFERENCE_LANGUAGES.has(lang)

  /**
   * Pinned, because the exclusion above is otherwise a way to raise the
   * number: dropping a low-agreement language from the reference pipeline
   * would take its disagreement out of the average instead of fixing it.
   * Adding a grammar here has to be a deliberate edit with a reason.
   */
  const WITHOUT_REFERENCE = ['mojo']

  it('excludes only the languages highlight.js has no grammar for', () => {
    const excluded = corpus.map(([lang]) => lang).filter((lang) => !hasReference(lang))
    expect(excluded.sort()).toEqual(WITHOUT_REFERENCE)
  })

  /** The thirteen samples the corpus started with. */
  const ORIGINAL = new Set([
    'bash',
    'css',
    'diff',
    'go',
    'html',
    'javascript',
    'json',
    'markdown',
    'python',
    'rust',
    'sql',
    'typescript',
    'yaml',
  ])

  /**
   * The thirteen the second round added.
   *
   * Kept as its own set so the twenty-six samples that existed before the
   * third round still answer to the floor they were measured against. Folding
   * them into the whole-corpus number instead would nearly triple the
   * characters a regression could hide in: the same drift that trips a 70%
   * floor over 27k characters passes a 68% floor over 52k.
   */
  const SECOND = new Set([
    'cpp',
    'dockerfile',
    'elixir',
    'graphql',
    'haskell',
    'ini',
    'lua',
    'makefile',
    'matlab',
    'mojo',
    'nginx',
    'perl',
    'scala',
  ])

  const agreementOver = (langs: (lang: string) => boolean): number => {
    let compared = 0
    let differing = 0
    for (const [lang, code] of corpus) {
      if (!langs(lang)) {
        continue
      }
      const result = colorAgreement(referenceSample(lang, code).html, syntaxHighlight(code, { lang }))
      compared += result.compared
      differing += result.differing
    }
    return (compared - differing) / compared
  }

  it(`keeps at least ${FLOOR * 100}% of visible characters the same colour`, () => {
    const agreement = agreementOver(hasReference)
    expect(agreement, `colour agreement fell to ${(agreement * 100).toFixed(1)}%`).toBeGreaterThanOrEqual(FLOOR)
  })

  it(`keeps at least ${PREVIOUS_FLOOR * 100}% on the corpus as it stood before the third round`, () => {
    const agreement = agreementOver((lang) => (ORIGINAL.has(lang) || SECOND.has(lang)) && hasReference(lang))
    expect(agreement, `colour agreement fell to ${(agreement * 100).toFixed(1)}%`).toBeGreaterThanOrEqual(
      PREVIOUS_FLOOR,
    )
  })

  it(`keeps at least ${ORIGINAL_FLOOR * 100}% on the languages that shipped before`, () => {
    // The number this change must not move. Splitting it out is what makes
    // the lower whole-corpus floor above an honest re-measurement rather
    // than a loosened assertion.
    const agreement = agreementOver((lang) => ORIGINAL.has(lang) && hasReference(lang))
    expect(agreement, `colour agreement fell to ${(agreement * 100).toFixed(1)}%`).toBeGreaterThanOrEqual(
      ORIGINAL_FLOOR,
    )
  })
})

// --- the contract the compat layer adds on its own -------------------------

describe('compat surface', () => {
  it('keeps the standardLanguages key set, so StandardLanguageKey is unchanged', () => {
    // Compared against the key set the old package exported, so a name
    // dropped from `standardLanguages` here would narrow `StandardLanguageKey`
    // and fail this test rather than break a consumer's types.
    expect(Object.keys(standardLanguages).sort()).toEqual([...REFERENCE_STANDARD_LANGUAGES].sort())
  })

  it('reports exactly which standard languages have no grammar', () => {
    // `plaintext` is the one name with nothing to highlight; it renders as
    // escaped text, exactly as the lowlight pipeline renders it.
    expect(unsupportedLanguages).toEqual(['plaintext'])
  })

  it('never throws on an unknown language, unlike resolveGrammar', () => {
    const html = syntaxHighlight('whatever', { lang: 'nonexistent' })
    expect(html).toContain('class="hljs language-nonexistent"')
    expect(html).toContain('whatever')
  })

  it('resolves unknown scopes up the chain', () => {
    expect(hljsClass('string.heredoc.bash')).toBe('hljs-string')
    expect(hljsClass('nonsense')).toBe(null)
  })

  it('gives operators a class, so they can be colored like punctuation', () => {
    expect(syntaxHighlight('let c = Client::new();\n', { lang: 'rust' })).toContain(
      '<span class="hljs-operator">::</span>',
    )
    expect(syntaxHighlight('const a = 1\n', { lang: 'javascript' })).toContain('<span class="hljs-operator">=</span>')
  })

  it('treats prototype-named scopes as unmapped rather than inherited members', () => {
    // A grammar is data a caller supplies, so a scope named `constructor` must
    // not resolve off Object.prototype into a function.
    expect(hljsClass('constructor')).toBe(null)
    expect(hljsClass('toString')).toBe(null)
    expect(hljsClass('__proto__')).toBe(null)
  })

  it('ignores credentials shorter than three characters', () => {
    const html = syntaxHighlight('ab cd', {
      lang: 'plaintext',
      maskCredentials: 'ab',
    })
    expect(html).not.toContain('credential')
  })

  it('masks a credential the tokenizer splits across tokens', () => {
    // `sk_live.abc123` unquoted is a name, a `.` and a member: three spans.
    // Searching the finished HTML for it missed it and left it on screen.
    const html = syntaxHighlight('api_key = sk_live.abc123\nclient = Client(api_key)', {
      lang: 'python',
      maskCredentials: 'sk_live.abc123',
    })
    expect(html).toContain('<span class="credential"><span class="credential-value">sk_live.abc123</span></span>')
  })

  it('never masks inside the markup itself', () => {
    // A credential that reads like markup used to be replaced inside tag names
    // and class attributes, corrupting the output.
    for (const credential of ['span', 'class', 'hljs']) {
      const code = `const x = "${credential}" // ${credential}`
      const html = syntaxHighlight(code, { lang: 'javascript', maskCredentials: credential })
      expect(textFromHtml(html), credential).toBe(code)
      expect(html.match(/credential-value/g)?.length, credential).toBe(2)
    }
  })

  it('masks a credential containing characters HTML escapes', () => {
    const html = syntaxHighlight('token = "a&b<c"', { lang: 'python', maskCredentials: 'a&b<c' })
    expect(html).toContain('<span class="credential"><span class="credential-value">a&amp;b&lt;c</span></span>')
  })

  it('masks every line a credential appears on in line mode', () => {
    const html = syntaxHighlight('a = "secret"\nb = "secret"', {
      lang: 'python',
      lineNumbers: true,
      maskCredentials: 'secret',
    })
    expect(html.match(/credential-value/g)?.length).toBe(2)
  })

  it.each(['\n', '\r\n'])('masks multiline credentials with %j line endings', (newline) => {
    const credential = `abc${newline}${newline}def`
    const code = `const token = ${credential};`
    for (const lang of ['plaintext', 'javascript']) {
      for (const lineNumbers of [false, true]) {
        const html = syntaxHighlight(code, { lang, lineNumbers, maskCredentials: credential })
        const masked = [...html.matchAll(/<span class="credential-value">([\s\S]*?)<\/span>/g)].map((match) => match[1])
        const maskedLines = newline === '\n' ? ['abc', 'def'] : ['abc\r', '\r', 'def']
        expect(masked).toEqual(lineNumbers ? maskedLines : [credential])
        expect(textFromHtml(html)).toBe(lineNumbers ? `${code}\n` : code)
      }
    }
  })

  it('accepts a single credential string as well as an array', () => {
    const one = syntaxHighlight('token abcdef', {
      lang: 'plaintext',
      maskCredentials: 'abcdef',
    })
    const many = syntaxHighlight('token abcdef', {
      lang: 'plaintext',
      maskCredentials: ['abcdef'],
    })
    expect(one).toBe(many)
  })

  it('treats a language named after an Object member as unknown', () => {
    // ```constructor is a fence a document can write, and the lowlight
    // pipeline renders it as plain text rather than throwing. So must we.
    for (const lang of ['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty']) {
      const html = syntaxHighlight('x = 1', { lang })
      expect(html, lang).toContain(`language-${lang}`)
      expect(html, lang).toContain('x = 1')
    }
  })
})
