import { preventPollution } from '@scalar/helpers/object/prevent-pollution'

import { getSegmentsFromPath } from '@/helpers/get-segments-from-path'

/**
 * Sets a value at a specified path in an object, creating intermediate objects/arrays as needed.
 * This function traverses the object structure and creates any missing intermediate objects
 * or arrays based on the path segments. If the next segment is a numeric string, it creates
 * an array instead of an object.
 *
 * ⚠️ Warning: Be careful with object keys that look like numbers (e.g. "123") as this function
 * will interpret them as array indices and create arrays instead of objects. If you need to
 * use numeric-looking keys, consider prefixing them with a non-numeric character.
 *
 * @param obj - The target object to set the value in
 * @param path - The JSON pointer path where the value should be set
 * @param value - The value to set at the specified path
 * @throws {Error} If the path is invalid or targets the root ('')
 *
 * @example
 * const obj = {}
 * setValueAtPath(obj, '/foo/bar/0', 'value')
 * // Result:
 * // {
 * //   foo: {
 * //     bar: ['value']
 * //   }
 * // }
 *
 * @example
 * const obj = { existing: { path: 'old' } }
 * setValueAtPath(obj, '/existing/path', 'new')
 * // Result:
 * // {
 * //   existing: {
 * //     path: 'new'
 * //   }
 * // }
 *
 * @example
 * // ⚠️ Warning: This will create an array instead of an object with key "123"
 * setValueAtPath(obj, '/foo/123/bar', 'value')
 * // Result:
 * // {
 * //   foo: [
 * //     undefined,
 * //     undefined,
 * //     undefined,
 * //     { bar: 'value' }
 * //   ]
 * // }
 */
export function setValueAtPath(
  obj: any,
  path: string,
  value: any,
  parsePath: (path: string) => string[] = getSegmentsFromPath,
): void {
  if (typeof path !== 'string') {
    throw new TypeError('Expected a string JSON pointer')
  }

  if (path === '') {
    throw new Error("Cannot set value at root ('') pointer")
  }

  const parsedPath = parsePath(path)
  if (!Array.isArray(parsedPath)) {
    throw new TypeError('Expected an array of path segments')
  }

  const parts = [...parsedPath]
  for (const part of parts) {
    preventPollution(part)
  }

  let current = obj

  for (let i = 0; i < parts.length; i++) {
    const key = parts[i]
    const isLast = i === parts.length - 1

    const nextKey = parts[i + 1]
    const shouldBeArray = /^\d+$/.test(nextKey ?? '')

    if (isLast) {
      current[key] = value
    } else {
      if (!(key in current) || typeof current[key] !== 'object') {
        current[key] = shouldBeArray ? [] : {}
      }
      current = current[key]
    }
  }
}
