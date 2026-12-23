const TOKENS = /"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g
const INDENT = '  '

/**
 * Pretty-prints JSON text with the same layout as `JSON.stringify(JSON.parse(text), null, 2)`, but
 * keeps every value as written. Parsing into JavaScript numbers rounds integers above 2^53, so a
 * snippet would send a different ID than the one in the request.
 *
 * Throws when the text is not valid JSON, like `JSON.parse` does.
 *
 * @example formatJsonText('{"id":1866542978912034817}')
 */
export const formatJsonText = (text: string): string => {
  JSON.parse(text)

  const tokens = text.match(TOKENS) ?? []
  let depth = 0

  return tokens
    .map((token, index) => {
      if (token === '{' || token === '[') {
        const isEmpty = tokens[index + 1] === '}' || tokens[index + 1] === ']'
        depth += 1
        return isEmpty ? token : `${token}\n${INDENT.repeat(depth)}`
      }
      if (token === '}' || token === ']') {
        const isEmpty = tokens[index - 1] === '{' || tokens[index - 1] === '['
        depth -= 1
        return isEmpty ? token : `\n${INDENT.repeat(depth)}${token}`
      }
      if (token === ',') {
        return `,\n${INDENT.repeat(depth)}`
      }
      return token === ':' ? ': ' : token
    })
    .join('')
}
