/**
 * Reserved characters we can safely decode in query values when OpenAPI
 * `allowReserved` is enabled.
 *
 * We intentionally keep percent-encodings for characters that can break query
 * parsing (`#`, `&`, `=`, `?`, `[`, `]`) or change x-www-form-urlencoded
 * semantics (`+`).
 *
 * @see https://spec.openapis.org/oas/v3.2.1.html#parameter-object
 */
const DECODABLE_RESERVED_CHARACTERS_BY_PERCENT_ENCODING: Record<string, string> = {
  '21': '!',
  '24': '$',
  '27': "'",
  '28': '(',
  '29': ')',
  '2A': '*',
  '2C': ',',
  '2F': '/',
  '3A': ':',
  '3B': ';',
  '40': '@',
}

/** Restores safe reserved characters and pre-encoded triples after form or component encoding. */
const decodeReservedCharacters = (value: string): string =>
  value.replace(/%25(?=[0-9A-Fa-f]{2})|%([0-9A-Fa-f]{2})/g, (match, code: string | undefined) =>
    code === undefined ? '%' : (DECODABLE_RESERVED_CHARACTERS_BY_PERCENT_ENCODING[code.toUpperCase()] ?? match),
  )

/** Encodes a raw query value while keeping the reserved characters that are safe in query data. */
export const encodeReservedQueryValue = (value: string): string => {
  // Match the URLSearchParams conversion used by Test Request for lone surrogates.
  const wellFormedValue = value.replace(/\p{Surrogate}/gu, '\uFFFD')
  return decodeReservedCharacters(encodeURIComponent(wellFormedValue))
}

const decodeQueryKey = (key: string): string => {
  try {
    return decodeURIComponent(key.replaceAll('+', '%20'))
  } catch {
    return key
  }
}

/**
 * Restores reserved expansion for marked keys in a query serialized from raw values.
 */
export const applyAllowReservedToUrl = (url: string, allowReservedQueryParameters: Set<string>): string => {
  if (allowReservedQueryParameters.size === 0) {
    return url
  }

  const queryStart = url.indexOf('?')
  if (queryStart === -1) {
    return url
  }

  const hashStart = url.indexOf('#', queryStart)
  const urlPrefix = url.slice(0, queryStart + 1)
  const query = hashStart === -1 ? url.slice(queryStart + 1) : url.slice(queryStart + 1, hashStart)
  const hash = hashStart === -1 ? '' : url.slice(hashStart)

  if (!query) {
    return url
  }

  const decodedQuery = query
    .split('&')
    .map((segment) => {
      if (!segment) {
        return segment
      }

      const equalsIndex = segment.indexOf('=')
      const rawKey = equalsIndex === -1 ? segment : segment.slice(0, equalsIndex)
      const key = decodeQueryKey(rawKey)

      if (!allowReservedQueryParameters.has(key) || equalsIndex === -1) {
        return segment
      }

      const rawValue = segment.slice(equalsIndex + 1)
      return `${rawKey}=${decodeReservedCharacters(rawValue)}`
    })
    .join('&')

  return `${urlPrefix}${decodedQuery}${hash}`
}
