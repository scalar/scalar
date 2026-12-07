import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Script } from 'node:vm'

import { describe, expect, it } from 'vitest'

import builtCss from '../dist/style.css?raw'

describe('dist', () => {
  it('does not include Vue deep selectors in built css', () => {
    expect(builtCss).not.toContain(':deep')
  })

  it('ships a web component bundle that can load as a classic script', () => {
    const filename = resolve(import.meta.dirname, '../dist/webComponent/component.js')
    const code = readFileSync(filename, 'utf8')

    expect(() => new Script(code, { filename })).not.toThrow()
  })
})
