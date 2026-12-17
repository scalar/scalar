/**
 * Escapes single quotes in a string for safe use inside bash single-quoted strings.
 * In bash, you cannot directly escape a single quote inside single quotes (i.e., 'hell\'o' is invalid).
 * Instead, you must close the single quotes, insert an escaped single quote, then reopen the single quotes:
 *
 * ```bash
 * 'hell'\''o'
 * ```
 *
 * This is why escaping a single quote in bash is not as simple as just using a backslash (\' does not work).
 *
 * @example "hell'o" becomes "hell'\''o"
 */
export const escapeSingleQuotes = (value: string): string => value.replace(/'/g, "'\\''")

/**
 * Single-quotes a value for the shell unless it is a plain word of letters, digits, `.`, `_` and `-`.
 * Common values like `POST` stay readable, and anything else (a custom method with `;`, `$()` or a
 * newline, say) reaches the command as one literal argument.
 *
 * @example quoteShellWord('POST') // POST
 * @example quoteShellWord('A B') // 'A B'
 */
export const quoteShellWord = (value: string): string =>
  /^[A-Za-z0-9._-]+$/.test(value) ? value : `'${escapeSingleQuotes(value)}'`
