import { describe, expect, it } from 'vitest'
import { parse as parseYaml } from 'yaml'

import { parseDocument } from './parse-document'

describe('parse-document', () => {
  it.each([
    ['{"x":1,"x":2}', 1, 8],
    ['{"__proto__":1,"__proto__":2}', 1, 16],
    [String.raw`{"items":[{"a":{},"\u0061":{"nested":1}}]}`, 1, 19],
    [String.raw`[{"a:b":"\":","a:b":"\\"}]`, 1, 15],
    ['{\r\n\t"x":1,\r\n\t"x":2\r\n}', 3, 2],
    ['['.repeat(100) + '{"x":1,"x":2}' + ']'.repeat(100), 1, 108],
  ])('reports duplicate key locations for %s', (source, line, column) => {
    expect(() => parseDocument(source)).toThrow(`Map keys must be unique at line ${line}, column ${column}:`)
  })

  it.each([
    ['{"key": [}', 'Flow sequence in block collection'],
    ['{\n\t"key": [}', 'Flow sequence in block collection'],
    ['{"a":1}\r', 'Unexpected scalar at node end'],
  ])('preserves YAML diagnostics for %j', (source, message) => {
    expect(() => parseDocument(source)).toThrow(message)
  })

  const yaml = ['', 'null', '[]', '{}', 'false', '{key: value}', '[a, b]', 'a: &a 1\nb: *a']
  const whitespace = ['{\r"a":1}', '\r\n{\r\n  "x": 1\r\n}', '\t{\n\t"key": [1, 2]\n}']
  it.each([
    ...yaml,
    ...whitespace,
    String.raw`[{"key":"https://api.test/\":","__proto__":1},{"key":"\\","\u0061":-0}]`,
    '['.repeat(105) + '1' + ']'.repeat(105),
  ])('matches YAML parsing for %j', (source) => {
    expect(parseDocument(source)).toStrictEqual(parseYaml(source))
  })
})
