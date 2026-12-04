// @vitest-environment node
import tailwindcss from '@tailwindcss/vite'
import { type Plugin, build } from 'vite'
import { describe, expect, it } from 'vitest'

import { tailwindShadowRootDefaults } from './tailwind-shadow-root-defaults'

const ENTRY = `${import.meta.dirname}/virtual.js`
const STYLES = `${import.meta.dirname}/virtual.css`

/** Serves a stylesheet from memory, imported as a string like the web component does. */
const virtualStyles = (css: string): Plugin => ({
  name: 'virtual-styles',
  enforce: 'pre',
  resolveId: (id) => (id === ENTRY || id.startsWith(STYLES) ? id : undefined),
  load: (id) => {
    if (id === ENTRY) {
      return `import styles from '${STYLES}?inline'; export default styles`
    }
    return id.startsWith(STYLES) ? css : undefined
  },
})

/** Builds the stylesheet with the real Tailwind and minifier, and returns the bundled code. */
const buildStyles = async (css: string, plugins: Plugin[]): Promise<string> => {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [virtualStyles(css), tailwindcss(), ...plugins],
    build: { write: false, lib: { entry: ENTRY, formats: ['es'], fileName: 'entry' } },
  })
  const [output] = [result].flat()
  if (!output || !('output' in output)) {
    throw new Error('Expected a build result')
  }
  return output.output[0].code
}

const utilities = '@import "tailwindcss/utilities.css" source(none); @source inline("border ring-1");'

describe('tailwind-shadow-root-defaults', () => {
  it('applies the variable defaults without a browser check', async () => {
    const before = await buildStyles(utilities, [])
    const after = await buildStyles(utilities, [tailwindShadowRootDefaults(STYLES)])

    expect(before).toMatch(/@layer properties\s*\{\s*@supports/)
    expect(after).toMatch(/@layer properties\s*\{\s*(?:@media all\s*\{\s*)?\*[^{}]*\{\s*--tw-border-style:\s*solid[;}]/)
  })

  it('keeps the unit on length defaults so they stay valid inside calc()', async () => {
    const code = await buildStyles(utilities, [tailwindShadowRootDefaults(STYLES)])

    expect(code).toMatch(/@layer properties\s*\{[^}]*--tw-ring-offset-width:\s*0px/)
  })

  it('leaves other stylesheets with Tailwind defaults alone', async () => {
    const otherStylesheet = `${import.meta.dirname}/other.css`

    expect(await buildStyles(utilities, [tailwindShadowRootDefaults(otherStylesheet)])).toBe(
      await buildStyles(utilities, []),
    )
  })

  it.each([
    ['no Tailwind output', '.plain { color: red }'],
    [
      'a property registration with different whitespace',
      '@property\n--tw-border-style { syntax: "*"; inherits: false; initial-value: solid }',
    ],
    [
      'an unrelated feature query in the properties layer',
      `@property --tw-border-style { syntax: "*"; inherits: false; initial-value: solid }
       @layer properties { @supports (display: grid) { * { color: red } } }`,
    ],
  ])('fails the build with %s and no Tailwind fallback', async (_label, css) => {
    await expect(buildStyles(css, [tailwindShadowRootDefaults(STYLES)])).rejects.toThrow('Could not find the fallback')
  })
})
