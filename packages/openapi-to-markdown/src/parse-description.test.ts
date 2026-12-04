import type { Nodes } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'
import { describe, expect, it } from 'vitest'

import { createDescriptionParser } from './parse-description'

const serializer = unified().use(remarkGfm).use(remarkStringify, { bullet: '-' })
const stringify = async (value: string): Promise<string> =>
  serializer.stringify({ type: 'root', children: await createDescriptionParser()()(value) })

const identifiers = (node: Nodes): string[] => [
  ...('identifier' in node ? [node.identifier] : []),
  ...('children' in node ? node.children.flatMap(identifiers) : []),
]

describe('parse-description', () => {
  it('reads plain one-line descriptions exactly as the Markdown parser does', async () => {
    const parse = createDescriptionParser()()
    const parser = unified().use(remarkParse).use(remarkGfm)
    const withoutPositions = (value: unknown): unknown =>
      JSON.parse(JSON.stringify(value, (key, entry) => (key === 'position' ? undefined : entry)))
    // Plain sentences skip the parser; anything that could be Markdown still goes through it.
    for (const value of [
      'The number of items to return.',
      '  Leading and trailing spaces are trimmed.  ',
      'Numbers like 3.5 and percentages like 20% stay text.',
      'Parentheses (like these), quotes "like these" and a colon: stay text.',
      '- item',
      '1. item',
      '---',
      'See https://example.com',
      'A **bold** word',
      'A &amp; B',
      '    indented code',
    ]) {
      expect(withoutPositions(await parse(value))).toStrictEqual(withoutPositions(parser.parse(value).children))
    }
  })

  it('preserves Markdown blocks, inline syntax, and code without HTML conversion', async () => {
    const value =
      '# Heading\n\n**Bold** and *italic* with `a<b>`.\n\n- first\n  - nested\n\n```unknown-language\n<div>literal & content</div>\n```\n\n| A | B |\n| - | - |\n| one | two |\n'
    expect(await stringify(value)).toBe(
      '# Heading\n\n**Bold** and *italic* with `a<b>`.\n\n- first\n  - nested\n\n```unknown-language\n<div>literal & content</div>\n```\n\n| A   | B   |\n| --- | --- |\n| one | two |\n',
    )
  })

  it('removes images and neutralizes unsafe links', async () => {
    expect(
      await stringify(
        '![hidden](https://example.com/image.png) [safe](https://example.com) [unsafe](javascript:alert)',
      ),
    ).toBe('[safe](https://example.com) [unsafe]()\n')
  })

  it('converts raw HTML and strips dangerous elements while retaining inline Markdown', async () => {
    // The space between the two runs survives: the unified renderer used to drop it.
    expect(
      await stringify('<p>**Hello** <em>world</em></p><script>alert(1)</script><style>bad</style><img src="x">'),
    ).toBe('**Hello** *world*\n')
  })

  it('retains Scalar alerts', async () => {
    expect(await stringify('> [!NOTE]\n> Remember **this**.')).toBe('Remember **this**.\n')
    expect(await stringify('> [!SUCCESS]\n> Done.')).toBe('Done.\n')
    expect(await stringify('> [!note]\n> Remember.')).toBe('Remember.\n')
    expect(await stringify('> [!WaRnInG]\n> Careful.')).toBe('Careful.\n')
  })

  it('keeps fenced code and its language in descriptions with raw HTML', async () => {
    expect(await stringify('<p>Example</p>\n\n```js\nconst label = "A & B"\n```')).toBe(
      'Example\n\n```js\nconst label = "A & B"\n```\n',
    )
  })

  it('removes empty image wrappers without leaving Markdown artifacts', async () => {
    expect(await stringify('**![hidden](https://example.com/image.png)**')).toBe('')
    expect(await stringify('[![hidden](https://example.com/image.png)](https://example.com)')).toBe('')
    expect(await stringify('> - ***![hidden](https://example.com/image.png)***')).toBe('')
    expect(await stringify('# ![hidden](https://example.com/image.png)')).toBe('')
    expect(await stringify('**Keep ![hidden](https://example.com/image.png) this**')).toBe('**Keep  this**\n')
  })

  it('resolves reference links within each description, independent of render order', async () => {
    const descriptions = createDescriptionParser()
    const render = descriptions()
    const a = '[read][docs]\n\n[docs]: https://a.example'
    const b = '[read][docs]\n\n[docs]: https://b.example'
    const first = await render(a)
    const second = await render(b)
    // The parser resolves references while it reads them, so two descriptions on one page cannot
    // share a definition: there are none left to share.
    expect([...first, ...second].flatMap(identifiers)).toStrictEqual([])
    expect(await descriptions()(b)).toStrictEqual(await createDescriptionParser()()(b))
    expect(serializer.stringify({ type: 'root', children: [...first, ...second] })).toBe(
      '[read](https://a.example)\n\n[read](https://b.example)\n',
    )
  })

  it('isolates footnotes and repeated fragments in concurrent renders', async () => {
    const descriptions = createDescriptionParser()
    const content = 'Text[^note].\n\n[^note]: Footnote.'
    const a = descriptions()
    const b = descriptions()
    const [first, independent] = await Promise.all([a(content), b(content)])
    const repeated = await a(content)
    expect(first).toStrictEqual(independent)
    expect(first.flatMap(identifiers)).toStrictEqual(['description-0-note', 'description-0-note'])
    expect(repeated.flatMap(identifiers)).toStrictEqual(['description-1-note', 'description-1-note'])
  })
  it('removes image-only definitions and unused footnotes', async () => {
    expect(
      await stringify(
        '![hidden][image]\n\n[image]: https://example.com/hidden.png\n\n[^unused]: [unused][link]\n\n[link]: https://example.com/unused',
      ),
    ).toBe('')
  })
})
