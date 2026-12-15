import { describe, expect, it } from 'vitest'

import { toLanguageTag } from './to-language-tag'

describe('to-language-tag', () => {
  it.each([
    [undefined, 'en'],
    [42, 'en'],
    ['nl', 'nl'],
    ['zh_Hant_TW', 'zh-Hant-TW'],
    ['fr--CA', 'fr'],
    ['fr_FR.UTF-8', 'fr'],
    ['  _  ', 'en'],
  ])('resolves %s to %s', (locale, language) => {
    expect(toLanguageTag(locale)).toBe(language)
  })
})
