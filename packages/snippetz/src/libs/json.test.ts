import { describe, expect, it } from 'vitest'

import { formatJsonText } from './json'

describe('json', () => {
  describe('formatJsonText', () => {
    it('keeps numbers as written', () => {
      expect(formatJsonText('{"id":1866542978912034817,"rate":1.10,"big":1e400}')).toBe(`{
  "id": 1866542978912034817,
  "rate": 1.10,
  "big": 1e400
}`)
    })

    it.each([
      '{}',
      '[ ]',
      '[[],{}]',
      '{"a":{},"b":[],"c":[1,{"d":null}],"e":true}',
      '{"a{":"}","b":"[1, 2]","c":"say \\"hi\\", ok: \\\\"}',
      '  { "text" : "line\u2028break" , "emoji" : "😀" }\n',
      '"text"',
      '42',
      'null',
    ])('formats %j with the same layout as JSON.stringify', (text) => {
      expect(formatJsonText(text)).toBe(JSON.stringify(JSON.parse(text), null, 2))
    })

    it('throws when the text is not valid JSON', () => {
      expect(() => formatJsonText('{"id": }')).toThrow(SyntaxError)
      expect(() => formatJsonText('')).toThrow(SyntaxError)
    })
  })
})
