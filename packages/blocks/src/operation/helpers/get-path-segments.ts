/** One piece of an operation path, as the request bar draws it */
export type PathSegment = {
  /** A slash, a path variable such as `{planetId}`, or the literal text between them */
  type: 'separator' | 'variable' | 'text'
  value: string
}

/** Captures each path variable, braces included, so `split` keeps them at the odd indexes */
const VARIABLE = /({[^{}]+})/

/**
 * Splits an operation path into slashes, path variables and the text between them.
 *
 * The request bar gives each kind its own look: slashes are set apart, variables become chips. The
 * values join back to the original path, so nothing is lost for a webhook name or an unusual path.
 *
 * @example
 * getPathSegments('/planets/{planetId}')
 * // [
 * //   { type: 'separator', value: '/' },
 * //   { type: 'text', value: 'planets' },
 * //   { type: 'separator', value: '/' },
 * //   { type: 'variable', value: '{planetId}' },
 * // ]
 */
export const getPathSegments = (path: string): PathSegment[] =>
  path
    .split(VARIABLE)
    .flatMap((part, index): PathSegment[] => {
      if (index % 2 === 1) {
        return [{ type: 'variable', value: part }]
      }

      return part.split(/(\/)/).map(
        (value): PathSegment => ({
          type: value === '/' ? 'separator' : 'text',
          value,
        }),
      )
    })
    .filter(({ value }) => value !== '')
