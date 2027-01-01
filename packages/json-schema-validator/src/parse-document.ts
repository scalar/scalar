import { YAML_MAX_ALIAS_COUNT } from '@scalar/helpers/general/yaml-max-alias-count'
import { isObjectLike } from '@scalar/helpers/object/is-object'
import { parse as parseYaml } from 'yaml'

/** JSON.parse discards duplicate keys. Each discarded key leaves an extra colon outside strings. */
const hasUniqueKeys = (source: string, parsed: unknown): boolean => {
  let keys = 0
  const visit = (value: unknown, depth: number): boolean => {
    if (!isObjectLike(value)) {
      return true
    }
    if (depth >= 100) {
      return false
    }
    const array = Array.isArray(value)
    const children = array ? value : Object.values(value)
    keys += array ? 0 : children.length
    return children.every((child) => visit(child, depth + 1))
  }
  if (!visit(parsed, 0)) {
    return false
  }

  let quoted = false
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '\\') {
      i++ // Skip escaped quotes and backslashes in already validated JSON.
    } else if (source[i] === '"') {
      quoted = !quoted
    } else if (!quoted && source[i] === ':') {
      keys--
    }
  }
  return keys === 0
}

/** Preserve YAML diagnostics for ambiguous or malformed JSON and standalone carriage returns. */
export const parseDocument = (source: string): unknown => {
  if (/^[ \t\r\n]*[\[{]/.test(source) && !/\r(?!\n)/.test(source)) {
    try {
      const parsed: unknown = JSON.parse(source)
      if (hasUniqueKeys(source, parsed)) {
        return parsed
      }
    } catch {
      // Flow-style YAML may also begin with a brace or bracket.
    }
  }
  return parseYaml(source, { maxAliasCount: YAML_MAX_ALIAS_COUNT })
}
