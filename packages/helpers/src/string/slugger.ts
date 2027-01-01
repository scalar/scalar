import { type SlugifyOptions, slugify } from './slugify'

/**
 * Creates a stateful slug generator that tracks previously seen slugs and
 * appends an incrementing numeric suffix to avoid collisions, mirroring the
 * behaviour of `github-slugger`.
 *
 * @example
 * const { slug, reset } = createSlugger()
 * slug('Hello World') // 'hello-world'
 * slug('Hello World') // 'hello-world-1'
 * slug('Hello World') // 'hello-world-2'
 * reset() // Clears the seen slugs
 * slug('Hello World') // 'hello-world'
 */
export const slugger = (options: SlugifyOptions = {}) => {
  const seen = new Map<string, number>()

  return {
    slug(v: string): string {
      const base = slugify(v, options)
      let count = seen.get(base) ?? 0
      let result = base

      // The numbered slug can already be taken by another string, for example `Example 1`
      while (seen.has(result)) {
        count += 1
        result = `${base}-${count}`
      }

      seen.set(base, count)
      if (result !== base) {
        seen.set(result, 0)
      }
      return result
    },

    reset() {
      seen.clear()
    },
  }
}
