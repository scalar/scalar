import { describe, expect, it } from 'vitest'

import { inlineCode, safeUrl, text, withBadges } from './markdown-nodes'

describe('markdown-nodes', () => {
  it('skips blank badges and ignores malformed positions and colors', () => {
    const title = text('Sensors')
    const badges = [null, {}, { name: 42 }, { name: '  ' }, { name: ' Beta ', position: 'left', color: 123 }]
    expect(withBadges(title, { 'x-badges': badges })).toStrictEqual([title, text(' '), inlineCode('Beta')])
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert',
    'java\nscript:alert',
    'data:text/html,payload',
    'file:///etc/passwd',
  ])('neutralizes unsafe URL %s', (url) => {
    expect(safeUrl(url)).toBe('')
  })
  it.each(['https://example.com', 'mailto:hello@example.com', '/relative', '../relative', '#anchor', '//example.com'])(
    'preserves supported URL %s',
    (url) => {
      expect(safeUrl(url)).toBe(url)
    },
  )
})
