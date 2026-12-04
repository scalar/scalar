import { describe, expect, it } from 'vitest'

import { createMarkdownSerializer, parseMarkdown } from './index'

describe('index', () => {
  it('preserves source positions, images, and serializer options at the package root', () => {
    const tree = parseMarkdown('**Bold**\n\n![Diagram](/diagram.png)')

    expect(tree.position?.start).toStrictEqual({ line: 1, column: 1, offset: 0 })
    expect(createMarkdownSerializer({ strong: '_' })(tree)).toBe('__Bold__\n\n![Diagram](/diagram.png)\n')
  })
})
