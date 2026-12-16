import { getOwnEntry } from '@/object/get-own-entry'
import { REGEX } from '@/regex/regex-helpers'

/**
 * This function takes a string and replaces both {single} and {{double}} curly brace variables with given values.
 * Use the replacePathVariables and replaceEnvVariables functions if you only need to replace one type of variable.
 */
export function replaceVariables(
  value: string,
  variablesOrCallback: Record<string, string | number> | ((match: string) => string),
) {
  // Replace all variables (example: {{ baseurl }} with an HTML tag)
  const doubleCurlyBrackets = /{{\s*([\w.-]+)\s*}}/g
  const singleCurlyBrackets = /{\s*([\w.-]+)\s*}/g

  const callback = (_: string, match: string): string => {
    if (typeof variablesOrCallback === 'function') {
      return variablesOrCallback(match)
    }
    return variablesOrCallback[match]?.toString() || `{${match}}`
  }

  // Loop through all matches and replace the match with the variable value
  return value.replace(doubleCurlyBrackets, callback).replace(singleCurlyBrackets, callback)
}

/** Replace {path} variables with their values */
export const replacePathVariables = (path: string, variables: Record<string, string> = {}): string =>
  path.replace(REGEX.PATH, (match, key) => getOwnEntry(variables, key) ?? match)

/** Replace {{env}} variables by trying the exact key first, then the trimmed key. */
export const replaceEnvVariables = (
  path: string,
  variables: Record<string, string> | ((key: string) => string | null) = {},
): string => {
  const lookup =
    typeof variables === 'function' ? variables : (key: string): string | undefined => getOwnEntry(variables, key)

  return path.replace(REGEX.VARIABLES, (match: string, rawKey: string): string => {
    const trimmedKey = rawKey.trim()
    return lookup(rawKey) ?? (trimmedKey === rawKey ? undefined : lookup(trimmedKey)) ?? match
  })
}
