import { describe, expect, it } from 'vitest'

import { encodeUriText } from './encode-uri-text'

describe('encode-uri-text', () => {
  describe('encodeUriText', () => {
    it.each([
      'GET /planets/{planetId}?fields=name&limit=10#moons',
      'A plus sign 1 + 1, a percent sign 100%, and an umlaut: Übersicht',
      // Whole surrogate pairs are characters like any other
      'Galaxy 🪐 and 𝒳',
      '',
    ])('encodes %j exactly like encodeURIComponent', (text) => {
      expect(encodeUriText(text)).toBe(encodeURIComponent(text))
      expect(decodeURIComponent(encodeUriText(text))).toBe(text)
    })

    it.each([
      ['a high half on its own', 'planets\ud83d', 'planets\ufffd'],
      ['a low half on its own', '\udca9planets', '\ufffdplanets'],
      ['two halves the wrong way round', '\udca9\ud83d', '\ufffd\ufffd'],
      ['a stray half beside a whole pair', '\ud83d\ud83d\udca9', '\ufffd\ud83d\udca9'],
    ])('replaces %s instead of throwing', (_case, text, expected) => {
      expect(() => encodeURIComponent(text)).toThrow(URIError)
      expect(decodeURIComponent(encodeUriText(text))).toBe(expected)
    })
  })
})
