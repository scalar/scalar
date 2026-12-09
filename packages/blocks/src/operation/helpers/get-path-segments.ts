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

/** One piece of a path variable, as the request bar draws it */
export type VariablePart = {
  /** A place a line may break, with the character after it, or the text between such places */
  type: 'joint' | 'text'
  value: string
}

/**
 * Captures each run of the characters a line may break after inside a path variable, with the
 * character that follows it. They are dashes, spaces, and the punctuation `?`, `!`, `/` and `|`,
 * which the Unicode line breaking rules let a line break after. `split` keeps these joints at the
 * odd indexes.
 */
const VARIABLE_JOINT = /([\p{Pd}\s?!/|]+.)/u

/**
 * Splits a path variable around the places a line may break inside it, so the request bar can keep
 * each of them on one line and a variable such as `{organization-id}` moves to the next line whole.
 * The values join back to the variable.
 *
 * @example
 * getVariableParts('{organization-id}')
 * // [
 * //   { type: 'text', value: '{organization' },
 * //   { type: 'joint', value: '-i' },
 * //   { type: 'text', value: 'd}' },
 * // ]
 */
export const getVariableParts = (variable: string): VariablePart[] =>
  variable
    .split(VARIABLE_JOINT)
    .map((value, index): VariablePart => ({ type: index % 2 === 1 ? 'joint' : 'text', value }))
    .filter(({ value }) => value !== '')
