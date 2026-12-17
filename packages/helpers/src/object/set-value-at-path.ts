import { isObject } from './is-object'
import { preventPollution } from './prevent-pollution'

/**
 * Sets a nested value on the target object using a path array, creating
 * intermediate plain objects as needed. Invalid path segments are rejected
 * before the target is accessed. A path with an empty segment leaves the
 * target unchanged.
 *
 * Unlike json-magic's `setValueAtPath` (which accepts a JSON-pointer string and
 * creates arrays for numeric segments), this helper uses an array of string
 * segments and only ever creates plain objects. It mirrors the shape of
 * `getValueAtPath` so the two compose cleanly.
 *
 * @example
 * ```ts
 * const target = {}
 * setValueAtPath(target, ['filter', 'status'], 'active')
 *
 * { filter: { status: 'active' } }
 * ```
 */
export const setValueAtPath = (target: Record<string, unknown>, path: readonly string[], value: unknown): void => {
  if (!Array.isArray(path)) {
    throw new TypeError('Expected an array of path segments')
  }

  // Use the validated segments even if accessing the target changes the caller's path.
  const segments = [...path]
  for (const segment of segments) {
    preventPollution(segment)
  }

  if (segments.includes('')) {
    return
  }

  let current = target
  for (const [index, key] of segments.entries()) {
    if (index === segments.length - 1) {
      current[key] = value
      return
    }

    const existing = current[key]
    const next = isObject(existing) ? existing : {}
    current[key] = next
    current = next
  }
}
