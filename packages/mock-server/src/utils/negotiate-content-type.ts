import type { Context } from 'hono'
import { accepts } from 'hono/accepts'

/** Accepted media types from the header, best first, without parameters and without refused (`q=0`) entries. */
const getAcceptedTypes = (header: string): string[] =>
  header
    .split(',')
    .map((entry, index) => {
      const [type = '', ...parameters] = entry.split(';').map((part) => part.trim())
      const quality = parameters.find((parameter) => /^q=/i.test(parameter))
      return { type: type.toLowerCase(), q: quality ? Number(quality.slice(2)) : 1, index }
    })
    .filter(({ type, q }) => type && q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index)
    .map(({ type }) => type)

/** A described media range such as `image/*` that covers the concrete accepted type. */
const findCoveringRange = (accepted: string, supported: string[]): string | undefined => {
  const [type] = accepted.split('/')
  return supported.find((key) => {
    const range = key.split(';')[0]!.trim().toLowerCase()
    return range === `${type}/*` || range === '*/*'
  })
}

/** Use the same response media-type preference for generated and custom-handler responses. */
export const negotiateContentType = (c: Context, content: Record<string, unknown> | undefined): string => {
  const supportedContentTypes = Object.keys(content ?? {})
  const fallback = supportedContentTypes.includes('application/json')
    ? 'application/json'
    : (supportedContentTypes[0] ?? 'text/plain;charset=UTF-8')
  const negotiated = accepts(c, {
    header: 'Accept',
    supports: supportedContentTypes,
    default: fallback,
  })
  const header = c.req.header('Accept')
  if (negotiated !== fallback || !header) {
    return negotiated
  }
  // Exact matches failed. A response described with a media range like `image/*` still answers `Accept: image/png`.
  for (const accepted of getAcceptedTypes(header)) {
    if (accepted.endsWith('/*')) {
      continue
    }
    if (supportedContentTypes.some((key) => key.split(';')[0]!.trim().toLowerCase() === accepted)) {
      return negotiated
    }
    const range = findCoveringRange(accepted, supportedContentTypes)
    if (range) {
      return range
    }
  }
  return negotiated
}
