import { describe, expect, it } from 'vitest'

import { registerLanguage, tokenize } from '../index'
import javascript from './javascript'

// Registered here so this suite stands on its own rather than depending on
// `src/all.ts` import order.
registerLanguage(javascript)

/** Tokens as the renderer sees them: adjacent ranges sharing a scope are one run. */
const runs = (code: string): [string, string | null][] => {
  const out: [string, string | null][] = []
  for (const token of tokenize(code, 'javascript')) {
    const last = out[out.length - 1]
    if (last && last[1] === token.scope) {
      last[0] += token.text
    } else {
      out.push([token.text, token.scope])
    }
  }
  return out
}

/** The scope carried by the first run whose text is exactly `text`, or null. */
const scopeOf = (code: string, text: string): string | null | undefined => runs(code).find((r) => r[0] === text)?.[1]

describe('javascript', () => {
  describe('function names', () => {
    it('scopes a function declaration', () => {
      expect(scopeOf('function greet() {}', 'greet')).toBe('function')
    })

    it('scopes a name bound to an arrow function', () => {
      expect(scopeOf('const compare = (a, b) => a !== b', 'compare')).toBe('function')
    })

    it('scopes a name bound to a single-parameter arrow function', () => {
      expect(scopeOf('const identity = x => x', 'identity')).toBe('function')
    })

    it('scopes a name bound to a function expression', () => {
      expect(scopeOf('const greet = function () {}', 'greet')).toBe('function')
    })

    it('scopes a name bound to an async arrow function', () => {
      expect(scopeOf('const load = async () => {}', 'load')).toBe('function')
    })

    it('leaves a name bound to a plain value unscoped as a function', () => {
      expect(scopeOf('const total = width * 2', 'total')).not.toBe('function')
    })

    it('leaves a destructuring binding alone', () => {
      expect(scopeOf('const [isOpen, setIsOpen] = useState(false)', 'isOpen')).not.toBe('function')
    })
  })

  describe('contextual keywords', () => {
    it.each([
      ['type Id = string', 'type'],
      ['type Box<T> = { value: T }', 'type'],
      ["export type { A } from './a'", 'type'],
      ["export type * from './a'", 'type'],
      ["import type * as A from './a'", 'type'],
      ["import { type A } from './a'", 'type'],
      ['namespace Api.V1 {}', 'namespace'],
      ["declare module 'vue' {}", 'module'],
      ['class A { get size() {} }', 'get'],
      ['class A { static set [key](v) {} }', 'set'],
      ["const a = { get 'x-y'() {} }", 'get'],
      ['class A { get #secret() {} }', 'get'],
      ['class A { get in() {} }', 'get'],
      ['class A { get in$() {} }', 'get'],
      ['class A{get[Symbol.iterator](){return 1}}', 'get'],
      ['const a={set[key](value){}}', 'set'],
      ['type is$ = 1', 'type'],
    ])('scopes a declaration in %j', (code, keyword) => {
      expect(scopeOf(code, keyword)).toBe('keyword.declaration')
    })

    it.each([
      ["import a from './a'", 'from'],
      ["export * from\n  './a'", 'from'],
      ["import a from'./a'", 'from'],
    ])('scopes an import in %j', (code, keyword) => {
      expect(scopeOf(code, keyword)).toBe('keyword.import')
    })

    it.each([
      ['on(type, handler)', 'type'],
      ["if (type === 'a') run()", 'type'],
      ['type * 2', 'type'],
      ['type instanceof Foo', 'type'],
      ['f(type as string)', 'type'],
      ["import type from './a'", 'type'],
      ["import type from\n  './a'", 'type'],
      ["import get from './a'", 'get'],
      ["import * as set from './a'", 'set'],
      ["import namespace from './a'", 'namespace'],
      ['f(get as (id: string) => string)', 'get'],
      ['set[0](x)', 'set'],
      ['set.add(value)', 'set'],
      ['for (const item of set) run()', 'set'],
      ['set[0]', 'set'],
      ['use(get, set)', 'get'],
      ['slice(from, to)', 'from'],
      ['namespace.name', 'namespace'],
    ])('does not scope the variable in %j as a keyword', (code, name) => {
      const scopes = tokenize(code, 'javascript')
        .filter((token) => new RegExp(`\\b${name}\\b`).test(token.text))
        .map((token) => token.scope)
      expect(scopes.every((scope) => scope === null)).toBe(true)
    })

    it.each(['module.exports = {}', "import module from './a'"])('scopes module as a builtin in %j', (code) => {
      expect(scopeOf(code, 'module')).toBe('variable.builtin')
    })
  })

  describe('calls versus comparisons', () => {
    it('scopes a call', () => {
      expect(scopeOf('doThing()', 'doThing')).toBe('function.call')
    })

    it('scopes a call with a generic argument list', () => {
      expect(scopeOf('useState<number>(0)', 'useState')).toBe('function.call')
    })

    it('scopes a call with nested generic arguments', () => {
      expect(scopeOf('useState<Array<string>>([])', 'useState')).toBe('function.call')
    })

    // `<` used to be enough on its own to read as the start of a generic call,
    // so every one of these painted a plain identifier as a function name.
    it('does not treat a less-than comparison as a call', () => {
      expect(scopeOf('if (count <= max) {}', 'count')).not.toBe('function.call')
    })

    it('does not treat a comparison inside an arrow body as a call', () => {
      expect(scopeOf('const f = (a, b) => b <= 10', 'b')).not.toBe('function.call')
    })

    it('does not treat JSX text as a call', () => {
      expect(scopeOf('<button>hi</button>', 'hi')).not.toBe('function.call')
    })

    it('does not treat a generic type annotation without a call as a call', () => {
      expect(scopeOf('let items: Array<string> = []', 'items')).not.toBe('function.call')
    })
  })

  describe('jsx', () => {
    it('leaves element text unscoped', () => {
      expect(runs('<button>Click me to open the Api Client</button>')).toContainEqual([
        'Click me to open the Api Client',
        null,
      ])
    })

    it('scopes a closing tag', () => {
      expect(runs('<button>hi</button>')).toEqual([
        ['<', 'punctuation.bracket'],
        ['button', 'tag'],
        ['>', 'punctuation.bracket'],
        ['hi', null],
        ['</', 'punctuation.bracket'],
        ['button', 'tag'],
        ['>', 'punctuation.bracket'],
      ])
    })

    it('scopes a fragment', () => {
      expect(runs('<>hi</>')).toEqual([
        ['<>', 'punctuation.bracket'],
        ['hi', null],
        ['</>', 'punctuation.bracket'],
      ])
    })

    it('scopes a self-closing element', () => {
      expect(scopeOf('<ApiClientReact />', 'ApiClientReact')).toBe('tag')
    })

    it('reads an interpolation in element text as an expression again', () => {
      expect(scopeOf('<p>{format(count)}</p>', 'format')).toBe('function.call')
      expect(scopeOf('<p>{format(count)}</p>', '{')).toBe('interpolation')
    })

    it('keeps nesting straight', () => {
      // The inner `</span>` closes the span, so `tail` is still element text
      // rather than an expression that ran on past the end of the markup.
      expect(runs('<div><span>head</span>tail</div>')).toContainEqual(['tail', null])
    })

    it('reads code after an element as code again', () => {
      // Nothing here should still be inside the element once it has closed.
      expect(scopeOf('const x = <b>hi</b>\nconst Total = 1', 'Total')).toBe('variable')
    })
  })
})
