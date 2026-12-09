/**
 * Percent-encodes text for a URL, like `encodeURIComponent`, without ever throwing.
 *
 * `encodeURIComponent` throws on half of a surrogate pair, which JSON can spell (`"\\ud83d"`) and
 * so an OpenAPI document can carry in a path or a title. The stray half is replaced with U+FFFD,
 * the replacement character, which is what a URL built with `URLSearchParams` does as well.
 *
 * @example
 * encodeUriText('GET /planets') // 'GET%20%2Fplanets'
 * encodeUriText('\\ud83d') // '%EF%BF%BD'
 */
export const encodeUriText = (text: string): string =>
  encodeURIComponent(
    // A whole pair is matched first and kept, so what the second alternative finds is a stray half.
    text.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (match) => (match.length === 2 ? match : '\uFFFD')),
  )
