import { describe, expect, it } from 'vitest'

import { toLanguageTag } from './to-language-tag'

describe('to-language-tag', () => {
  it.each([
    [undefined, 'en'],
    [42, 'en'],
    ['nl', 'nl'],
    ['zh_Hant_TW', 'zh-Hant-TW'],
    ['EN_us', 'EN-us'],
    ['i-Klingon', 'i-Klingon'],
    ['x-private', 'en'],
    ['en-u-ca-gregory-U-nu-latn', 'en'],
    ['en-u-ca-gregory-x-u-ca-gregory', 'en-u-ca-gregory-x-u-ca-gregory'],
    ['fr--CA', 'fr'],
    ['zh-yue', 'zh-yue'],
    ['de-DE-1901-1901', 'de'],
    ['en-u-ca-gregory-u-nu-latn', 'en'],
    ['fr_FR.UTF-8', 'fr'],
    ['  _  ', 'en'],
  ])('resolves %s to %s', (locale, language) => {
    expect(toLanguageTag(locale)).toBe(language)
  })
})
