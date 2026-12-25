/**
 * Generates a consistent indentation string based on the specified indentation level.
 */
function indent(level: number): string {
  return ' '.repeat(level * 2)
}

/** Escapes a value for a single-quoted PHP string literal, where only backslashes and quotes are special. */
const escapePhpString = (value: string): string => value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")

/** Wraps a value in a single-quoted PHP string literal. */
export const quotePhpString = (value: string): string => `'${escapePhpString(value)}'`

/** PHP interprets scheme-prefixed paths as stream wrappers. Uploads read local files. */
export const quotePhpFilePath = (path: string): string =>
  quotePhpString(/^[a-z][a-z0-9+.-]*:\/\//i.test(path) ? `./${path}` : path)

/** Render a file open that throws before Guzzle can send an empty request. */
export const openGuzzleUploadFile = (path: string): string =>
  `\\GuzzleHttp\\Psr7\\Utils::tryFopen(${quotePhpFilePath(path)}, 'rb')`

/** Returns the host a cookie jar should scope cookies to, falling back to localhost. */
export const getCookieDomain = (url: string): string => {
  if (!url) {
    return 'localhost'
  }

  try {
    return new URL(url).hostname || 'localhost'
  } catch {
    return 'localhost'
  }
}

/**
 * Represents a raw PHP code that should not be quoted, e.g. `fopen('test.txt', 'r')`.
 * If it consists of multiple lines, they will be indented properly.
 */
export class Raw {
  constructor(public value: string) {}
}

const isEmptyObject = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length === 0

/**
 * Parses a JSON body for `objectToString`. PHP encodes an empty array as `[]`, so empty objects are cast to keep
 * them `{}` in the request. Throws when the text is not valid JSON.
 */
export const parseJsonBody = (text: string): unknown =>
  JSON.parse(text, (_key, value) => (isEmptyObject(value) ? new Raw('(object) []') : value))

/**
 * Converts a JavaScript object or value into a PHP array or scalar string representation.
 * Handles nested arrays and objects, proper string escaping, and preserves indentation for readability.
 *
 * @example
 * objectToString({ foo: 'bar', baz: 'qux' }) // => "['foo' => 'bar', 'baz' => 'qux']"
 */
export function objectToString(data: unknown, level = 0): string {
  if (data === null || data === undefined) {
    return 'null'
  }

  if (data instanceof Raw) {
    const lines = data.value.split('\n')
    if (lines.length > 1) {
      const innerIndentation = indent(level + 1)
      return lines
        .map((line, index) => {
          if (index === 0) {
            return line
          }
          return `${innerIndentation}${line}`
        })
        .join('\n')
    }
    return data.value
  }

  if (typeof data === 'string') {
    return `'${escapePhpString(data)}'`
  }

  if (typeof data === 'number' || typeof data === 'boolean') {
    return String(data)
  }

  if (Array.isArray(data)) {
    if (data.length === 0) {
      return '[]'
    }

    const items = data.map((item) => objectToString(item, level + 1)).join(',\n' + indent(level + 1))

    return `[\n${indent(level + 1)}${items}\n${indent(level)}]`
  }

  if (typeof data === 'object') {
    const entries = Object.entries(data)
    if (entries.length === 0) {
      return '[]'
    }

    const items = entries
      .map(([key, value]) => `'${escapePhpString(key)}' => ${objectToString(value, level + 1)}`)
      .join(',\n' + indent(level + 1))

    return `[\n${indent(level + 1)}${items}\n${indent(level)}]`
  }

  return 'null'
}
