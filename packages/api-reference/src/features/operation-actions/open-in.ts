import { isLocalUrl } from '@scalar/helpers/url/is-local-url'
import { ScalarIconOpenAiLogo } from '@scalar/icons'
import type { Component } from 'vue'

import { encodeUriText } from '@/features/operation-actions/encode-uri-text'
import ClaudeIcon from '@/features/operation-actions/icons/ClaudeIcon.vue'
import CursorIcon from '@/features/operation-actions/icons/CursorIcon.vue'
import GrokIcon from '@/features/operation-actions/icons/GrokIcon.vue'
import PerplexityIcon from '@/features/operation-actions/icons/PerplexityIcon.vue'

/** An app an operation can be opened in, with a prompt that points the app at the OpenAPI document. */
export type OpenInTarget = {
  /** Stable identifier, used as the list key. */
  id: string
  /** The name of the app as it is written in the menu, for example "ChatGPT". */
  name: string
  /** The mark of the app. It is decorative: the name beside it is what names the link. */
  icon: Component
  /** Builds the link that opens the app with `prompt` already typed in. */
  makeUrl: (prompt: string) => string
}

/**
 * Builds a link that hands `prompt` to an app through query parameters.
 *
 * URLSearchParams writes a space as `+`, which every app that goes through here reads back as a space.
 */
const makeQueryUrl = (base: string, parameters: Record<string, string>): string => {
  const url = new URL(base)

  for (const [name, value] of Object.entries(parameters)) {
    url.searchParams.set(name, value)
  }

  return url.toString()
}

/** The apps of the "Open in" menu, in the order they are listed. */
export const OPEN_IN_TARGETS: OpenInTarget[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    icon: ScalarIconOpenAiLogo,
    // `hints=search` turns on search, so ChatGPT fetches the document instead of guessing what is in it.
    makeUrl: (prompt) => makeQueryUrl('https://chatgpt.com', { hints: 'search', prompt }),
  },
  {
    id: 'claude',
    name: 'Claude',
    icon: ClaudeIcon,
    makeUrl: (prompt) => makeQueryUrl('https://claude.ai/new', { q: prompt }),
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    icon: PerplexityIcon,
    // The bare `/?q=` redirects here, so we link to it directly.
    makeUrl: (prompt) => makeQueryUrl('https://www.perplexity.ai/search/new', { q: prompt }),
  },
  {
    id: 'grok',
    name: 'Grok',
    icon: GrokIcon,
    makeUrl: (prompt) => makeQueryUrl('https://grok.com/', { q: prompt }),
  },
  {
    id: 'cursor',
    name: 'Cursor',
    icon: CursorIcon,
    // The web link hands off to the desktop app, which shows a literal `+` for a space, so the
    // prompt is percent-encoded rather than form-encoded.
    makeUrl: (prompt) => `https://cursor.com/link/prompt?text=${encodeUriText(prompt)}`,
  },
]

/**
 * Top-level names that only resolve inside a private network, on top of the reserved ones
 * `isLocalUrl` already knows.
 */
const PRIVATE_NAME_SUFFIXES = [
  '.local',
  '.localdomain',
  '.internal',
  '.intranet',
  '.lan',
  '.home',
  '.corp',
  '.home.arpa',
]

/** The IPv4 ranges that are not routed on the internet, as a first address and the length of its prefix. */
const PRIVATE_IPV4_RANGES: [address: string, prefix: number][] = [
  // "This network"
  ['0.0.0.0', 8],
  // Private networks
  ['10.0.0.0', 8],
  ['172.16.0.0', 12],
  ['192.168.0.0', 16],
  // Shared address space of carrier-grade NAT
  ['100.64.0.0', 10],
  // Loopback
  ['127.0.0.0', 8],
  // Link-local
  ['169.254.0.0', 16],
  // Protocol assignments, documentation and benchmarking
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  // Multicast and everything reserved after it, up to the broadcast address
  ['224.0.0.0', 3],
]

/**
 * Reads a dotted IPv4 address as a number.
 *
 * The URL parser has already rewritten every other spelling of an address (`2130706433`, `0x7f.1`)
 * to four decimal parts, so this is the only form a host name can take.
 */
const parseIpv4 = (host: string): number | undefined => {
  const parts = host.split('.')

  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) {
    return undefined
  }

  return parts.reduce((address, part) => address * 256 + Number(part), 0)
}

const isPrivateIpv4 = (address: number): boolean =>
  PRIVATE_IPV4_RANGES.some(([start, prefix]) => {
    const size = 2 ** (32 - prefix)

    return Math.floor(address / size) === Math.floor((parseIpv4(start) ?? 0) / size)
  })

/**
 * Whether an IPv6 address, written the way the URL parser serializes it (lowercase, compressed and
 * without its brackets), is one that is not routed on the internet.
 */
const isPrivateIpv6 = (host: string): boolean => {
  // An IPv4 address wrapped in IPv6 (`::ffff:127.0.0.1`) is as reachable as the address inside.
  const mapped = host.match(/^::ffff:([\da-f]{1,4}):([\da-f]{1,4})$/)

  if (mapped) {
    return isPrivateIpv4(Number.parseInt(mapped[1] ?? '', 16) * 65536 + Number.parseInt(mapped[2] ?? '', 16))
  }

  // `parseInt` stops at the first colon, so this reads the first of the eight groups.
  const first = host.startsWith('::') ? 0 : Number.parseInt(host, 16)

  return (
    // `::`, `::1` and the rest of a block that is reserved
    first === 0 ||
    // Unique local addresses (fc00::/7)
    (first & 0xfe00) === 0xfc00 ||
    // Link-local addresses (fe80::/10) and the site-local ones they replaced (fec0::/10)
    (first & 0xff80) === 0xfe80 ||
    // Multicast (ff00::/8)
    (first & 0xff00) === 0xff00 ||
    // Documentation (2001:db8::/32)
    host.startsWith('2001:db8:')
  )
}

/**
 * Whether a host only exists on the visitor's machine or network, so that an app running somewhere
 * else could not reach it.
 */
const isPrivateHost = (protocol: string, hostname: string): boolean => {
  // A trailing dot spells out that the name is fully qualified. The host is the same without it.
  const host = hostname.replace(/\.$/, '')

  // Localhost, and the top-level names that are reserved for tests and examples
  if (isLocalUrl(`${protocol}//${host}`)) {
    return true
  }

  if (host.startsWith('[')) {
    return isPrivateIpv6(host.slice(1, -1))
  }

  const address = parseIpv4(host)

  if (address !== undefined) {
    return isPrivateIpv4(address)
  }

  // A name of a single label (`http://intranet/`) is looked up on the network the visitor is on.
  return !host.includes('.') || PRIVATE_NAME_SUFFIXES.some((suffix) => host.endsWith(suffix))
}

/**
 * A word that marks a query parameter as one that carries a secret: an API key, a token, a password,
 * or what signs a presigned URL, such as the `X-Amz-Signature` of S3, the `X-Goog-Credential` of
 * Google Cloud Storage or the `sig` of an Azure shared access signature.
 */
const SECRET_WORD =
  /^(?:[a-z\d]*(?:token|secret|password|passwd|signature|credential)s?|(?:api|access|auth|private|secret)?key|sig|auth|authorization|jwt|pwd)$/

/**
 * Whether a query parameter carries a secret.
 *
 * The name is read word by word, so `apiKey`, `x-api-key` and `private_token` count as much as
 * `api_key` and `token` do, while `keyword` and `author` do not.
 */
const isSecretParameter = (name: string): boolean =>
  // Azure Functions take their key as `?code=`. Only the whole name counts: `lang_code` is no key.
  name.toLowerCase() === 'code' ||
  name
    // `accessToken` becomes `access Token`, so its words split like those of `access_token`.
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z\d]+/)
    .some((word) => SECRET_WORD.test(word))

/**
 * Returns the absolute URL of the OpenAPI document when an app outside the visitor's machine could
 * fetch it, and `undefined` otherwise.
 *
 * The apps of the "Open in" menu read the document from their own servers. A document on localhost
 * or on a private network, one that was dropped in as a file, or one that only lives in the memory
 * of the page is out of their reach, so there is nothing useful to hand them.
 *
 * A URL that carries credentials is left out as well, whether as a user name and a password or in
 * the query (an API key, a token, the signature of a presigned URL): the URL is written into the
 * prompt of every app of the menu, and the credentials would go with it to whichever app the
 * visitor opens.
 *
 * @param sourceUrl - Where the document was loaded from. It may be relative to the page.
 * @param baseUrl - What a relative source is resolved against: the base URL of the page showing the
 * reference. Without it, only an absolute source can be told to be public.
 *
 * @example
 * getPublicDocumentUrl('https://cdn.example.com/openapi.json') // 'https://cdn.example.com/openapi.json'
 * getPublicDocumentUrl('/openapi.json', 'https://docs.example.com/reference') // 'https://docs.example.com/openapi.json'
 * getPublicDocumentUrl('/openapi.json', 'http://localhost:3000/reference') // undefined
 * getPublicDocumentUrl('http://192.168.1.20/openapi.json') // undefined
 * getPublicDocumentUrl('https://cdn.example.com/openapi.json?api_key=secret') // undefined
 */
export const getPublicDocumentUrl = (sourceUrl: string | undefined, baseUrl?: string): string | undefined => {
  if (!sourceUrl) {
    return undefined
  }

  try {
    const url = new URL(sourceUrl, baseUrl)

    // `file:`, `blob:` and `data:` documents only exist on the visitor's machine or in the page.
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return undefined
    }

    // Checked after resolving, because a relative source takes the user name and password of the page.
    if (url.username || url.password) {
      return undefined
    }

    // A secret in the query would go with the prompt just the same, and so would a presigned URL the
    // document redirected to, because the store records where a redirect ends. The app needs the
    // secret to fetch the document, so the URL is left out rather than handed over without it.
    if (Array.from(url.searchParams.keys()).some(isSecretParameter)) {
      return undefined
    }

    return isPrivateHost(url.protocol, url.hostname) ? undefined : url.href
  } catch {
    // Neither an absolute URL nor something the base URL can resolve.
    return undefined
  }
}

/**
 * Writes the prompt an app is opened with: it points the app at the OpenAPI document and names the
 * operation the visitor was looking at.
 *
 * @param input.documentUrl - The public URL of the OpenAPI document.
 * @param input.method - The HTTP method of the operation, in any letter case.
 * @param input.path - The path of the operation, or the name of the webhook.
 * @param input.isWebhook - Whether the operation is a webhook, which has a name instead of a method and a path.
 *
 * @example
 * makeOperationPrompt({ documentUrl: 'https://example.com/openapi.json', method: 'get', path: '/planets' })
 * // 'Read the OpenAPI document at https://example.com/openapi.json so I can ask questions about the GET /planets operation.'
 */
export const makeOperationPrompt = (input: {
  documentUrl: string
  method: string
  path: string
  isWebhook?: boolean
}): string => {
  const subject = input.isWebhook ? `${input.path} webhook` : `${input.method.toUpperCase()} ${input.path} operation`

  return `Read the OpenAPI document at ${input.documentUrl} so I can ask questions about the ${subject}.`
}
